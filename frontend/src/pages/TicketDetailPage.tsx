import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTicket, useUpdateTicketStatus } from '../hooks/useTicket';
import { useEstados } from '../hooks/useEstados';
import { useAuthStore } from '../store/authStore';
import Icon from '../components/Icon';
import Button from '../components/Button';

export default function TicketDetailPage() {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const { data: ticket, isLoading, isError } = useTicket(uuid || '');
  const { data: estados } = useEstados();
  const { mutate: updateStatus, isPending: isUpdating } = useUpdateTicketStatus();
  const { user } = useAuthStore();

  const [comentario, setComentario] = useState('');
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-stone-100 p-8">
        <div className="mx-auto max-w-4xl text-center">Cargando detalles del ticket...</div>
      </div>
    );
  }

  if (isError || !ticket) {
    return (
      <div className="min-h-screen bg-stone-100 p-8">
        <div className="mx-auto max-w-4xl rounded-lg bg-white p-8 text-center shadow-sm text-red-500">
          No se pudo cargar el ticket. Intenta nuevamente.
        </div>
      </div>
    );
  }

  const isTecnico = user?.role === 'TECNICO';
  const isTicketOpen = ticket.estado.nombre_estado !== 'Finalizado' && ticket.estado.nombre_estado !== 'Por_Validar';
  const showRegistrarSolucion = isTecnico && isTicketOpen;

  const handleRegistrarSolucion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uuid || !estados) return;
    
    // Find 'Por_Validar' state ID
    const porValidarState = estados.find(e => e.nombre_estado.toLowerCase() === 'por_validar');
    if (!porValidarState) {
      alert('Error: No se encontró el estado "Por Validar" en el sistema.');
      return;
    }

    updateStatus(
      { uuid, data: { id_estado: porValidarState.id_estado, comentario_cierre: comentario } },
      {
        onSuccess: () => {
          alert('Solución registrada correctamente.');
          navigate('/tickets');
        },
        onError: () => {
          alert('Error al registrar la solución.');
        }
      }
    );
  };

  return (
    <div className="min-h-screen bg-stone-100 pb-12 pt-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <button
          onClick={() => navigate(-1)}
          className="mb-6 flex items-center text-sm font-medium text-stone-500 hover:text-stone-700"
        >
          <Icon name="chevron-left" className="mr-1 h-4 w-4" />
          Volver
        </button>

        <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
          {/* Header del Ticket */}
          <div className="border-b border-stone-200 px-6 py-5">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-stone-900">{ticket.titulo}</h1>
              <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-800">
                {ticket.estado.nombre_estado}
              </span>
            </div>
            <div className="mt-2 text-sm text-stone-500">
              Creado por {ticket.creador.nombre} {ticket.creador.apellido} el {new Date(ticket.fecha_creacion).toLocaleDateString()}
            </div>
          </div>

          {/* Cuerpo del Ticket */}
          <div className="px-6 py-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-medium text-stone-500">Descripción</h3>
                <p className="mt-2 text-sm text-stone-900">{ticket.descripcion}</p>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-stone-500">Ubicación</h3>
                  <p className="mt-1 text-sm text-stone-900">{ticket.ubicacion_texto || 'No especificada'}</p>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-stone-500">Prioridad</h3>
                  <p className="mt-1 text-sm text-stone-900">{ticket.prioridad.nombre_prioridad}</p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-stone-500">Categorías</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ticket.categorias_ticket.map(ct => (
                      <span key={ct.id_categoria} className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        {ct.categoria.nombre_categoria}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sección del Técnico: Registrar Solución */}
        {showRegistrarSolucion && (
          <div className="mt-8 overflow-hidden rounded-lg border border-emerald-200 bg-emerald-50 shadow-sm">
            <div className="border-b border-emerald-200 px-6 py-4">
              <h2 className="text-lg font-medium text-emerald-900">Registrar Solución</h2>
              <p className="text-sm text-emerald-700">Ingresa los detalles del trabajo realizado para enviar a validación.</p>
            </div>
            <div className="px-6 py-6">
              <form onSubmit={handleRegistrarSolucion} className="space-y-6">
                <div>
                  <label htmlFor="comentario" className="block text-sm font-medium text-stone-700">
                    Explicación del trabajo
                  </label>
                  <div className="mt-1">
                    <textarea
                      id="comentario"
                      name="comentario"
                      rows={4}
                      className="block w-full rounded-md border-stone-300 p-3 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 sm:text-sm"
                      placeholder="Describe qué reparaciones o ajustes realizaste..."
                      value={comentario}
                      onChange={(e) => setComentario(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* TODO: Implementar subida de foto de evidencia */}
                <div className="rounded-md border border-dashed border-stone-300 p-6 text-center bg-white">
                  <Icon name="eye" className="mx-auto h-8 w-8 text-stone-400" />
                  <p className="mt-2 text-sm text-stone-500">
                    Sube una foto de evidencia del trabajo terminado (Opcional).<br/>
                    <span className="text-xs text-stone-400 italic">Componente en desarrollo por otro miembro del equipo.</span>
                  </p>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={isUpdating || !comentario.trim()}>
                    {isUpdating ? 'Enviando...' : 'Enviar para Validación'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Historial (Opcional si viene en el payload) */}
        {ticket.historial && ticket.historial.length > 0 && (
          <div className="mt-8 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-200 px-6 py-4">
              <h2 className="text-lg font-medium text-stone-900">Historial del Ticket</h2>
            </div>
            <div className="px-6 py-6">
              <div className="flow-root">
                <ul className="-mb-8">
                  {ticket.historial.map((h, hIdx) => (
                    <li key={h.id_historial_ticket}>
                      <div className="relative pb-8">
                        {hIdx !== ticket.historial!.length - 1 ? (
                          <span className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-stone-200" aria-hidden="true" />
                        ) : null}
                        <div className="relative flex space-x-3">
                          <div>
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 ring-8 ring-white">
                              <Icon name="edit" className="h-4 w-4 text-stone-500" />
                            </span>
                          </div>
                          <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                            <div>
                              <p className="text-sm text-stone-500">
                                {h.accion}: <span className="font-medium text-stone-900">{h.valor_nuevo}</span>
                              </p>
                              <p className="text-xs text-stone-400">Por {h.usuario_accion.nombre} {h.usuario_accion.apellido}</p>
                            </div>
                            <div className="whitespace-nowrap text-right text-sm text-stone-500">
                              {new Date(h.fecha_cambio).toLocaleString()}
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
