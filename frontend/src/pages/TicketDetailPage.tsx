import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTicket, useUpdateTicketStatus, useUpdateTicketPriority, useUpdateTicketCategory, useAssignTecnico } from '../hooks/useTicket';
import { usePrioridades } from '../hooks/usePrioridades';
import { useCategorias } from '../hooks/useCategorias';
import { useTecnicosPorCategoria } from '../hooks/useTecnicosPorCategoria';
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

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';
  const [selectedPrioridad, setSelectedPrioridad] = useState<number | ''>('');
  const [selectedCategoria, setSelectedCategoria] = useState<number | ''>('');
  const [selectedTecnico, setSelectedTecnico] = useState<string>('');
  const [feedbackModal, setFeedbackModal] = useState<{ show: boolean, message: string, type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });
  const [hasInitializedAdminFields, setHasInitializedAdminFields] = useState(false);

  useEffect(() => {
    if (ticket && isAdmin && !hasInitializedAdminFields) {
      setTimeout(() => {
        if (ticket.prioridad) setSelectedPrioridad(ticket.prioridad.id_prioridad);
        if (ticket.categorias_ticket && ticket.categorias_ticket.length > 0) {
          setSelectedCategoria(ticket.categorias_ticket[0].id_categoria);
        }
        // Note: Find the active asignacion, or the latest one. We take the first one.
        const lastAsignacion = ticket.asignaciones?.find(a => a.estado_asignacion === 'Asignado');
        if (lastAsignacion) {
          setSelectedTecnico(lastAsignacion.tecnico.uuid_usuario);
        }
        setHasInitializedAdminFields(true);
      }, 0);
    }
  }, [ticket, isAdmin, hasInitializedAdminFields]);

  const { data: prioridades } = usePrioridades();
  const { data: categorias } = useCategorias();
  const { data: tecnicosData } = useTecnicosPorCategoria(selectedCategoria ? Number(selectedCategoria) : undefined);
  const tecnicos = tecnicosData || [];

  const { mutateAsync: updatePriorityAsync, isPending: isUpdatingPriority } = useUpdateTicketPriority();
  const { mutateAsync: updateCategoryAsync, isPending: isUpdatingCategory } = useUpdateTicketCategory();
  const { mutateAsync: assignTecnicoAsync, isPending: isAssigning } = useAssignTecnico();

  const [comentario, setComentario] = useState('');

  const handleGuardarCambios = async () => {
    if (!uuid) return;
    const promises = [];

    if (selectedPrioridad) {
      promises.push(updatePriorityAsync({ uuid, data: { id_prioridad: Number(selectedPrioridad) } }));
    }
    if (selectedCategoria) {
      promises.push(updateCategoryAsync({ uuid, data: { ids_categorias: [Number(selectedCategoria)] } }));
    }
    if (selectedTecnico) {
      promises.push(assignTecnicoAsync({ uuid, data: { uuid_tecnico: selectedTecnico } }));
    }

    if (promises.length === 0) {
      setFeedbackModal({ show: true, message: 'No has seleccionado ningún cambio para guardar.', type: 'error' });
      return;
    }

    try {
      await Promise.all(promises);
      setFeedbackModal({ show: true, message: 'Los cambios se han guardado correctamente.', type: 'success' });
      setSelectedPrioridad('');
      setSelectedCategoria('');
      setSelectedTecnico('');
    } catch (err) {
      console.error('Error guardando cambios:', err);
      setFeedbackModal({ show: true, message: 'Ocurrió un error al intentar guardar los cambios. Inténtalo de nuevo.', type: 'error' });
    }
  };

  const isSaving = isUpdatingPriority || isUpdatingCategory || isAssigning;

  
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

  // Lógica del Técnico
  // El usuario actual es el técnico asignado si existe una asignación activa (Asignado) hacia su ID.
  const isTecnicoAsignado = user?.role === 'TECNICO' && ticket?.asignaciones?.some(
    a => a.tecnico.id_usuario === user.id && a.estado_asignacion === 'Asignado'
  );

  const showIniciarTrabajo = isTecnicoAsignado && ticket?.estado?.nombre_estado === 'Asignado';
  const showRegistrarSolucion = isTecnicoAsignado && ticket?.estado?.nombre_estado === 'EnProceso';

  const handleIniciarTrabajo = () => {
    if (!uuid || !estados) return;
    const estadoEnProceso = estados.find(e => e.nombre_estado === 'EnProceso');
    if (!estadoEnProceso) {
      setFeedbackModal({ show: true, message: 'No se encontró el estado "EnProceso" en el sistema.', type: 'error' });
      return;
    }
    updateStatus(
      { uuid, data: { id_estado: estadoEnProceso.id_estado } },
      {
        onSuccess: () => {
          setFeedbackModal({ show: true, message: 'Has comenzado a trabajar en este ticket.', type: 'success' });
        },
        onError: () => {
          setFeedbackModal({ show: true, message: 'Error al cambiar el estado del ticket.', type: 'error' });
        }
      }
    );
  };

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
          setFeedbackModal({ show: true, message: 'Error al registrar la solución.', type: 'error' });
        }
      }
    );
  };

  return (
    <>
      <div className="min-h-screen bg-stone-100">
        <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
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

        {/* Panel de Administración */}
        {isAdmin && (
          <div className="mt-8 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-200 px-6 py-4 bg-stone-50">
              <h2 className="text-lg font-medium text-stone-900">Panel de Administración</h2>
              <p className="text-sm text-stone-500">Asigna prioridad, categoría y técnico a este ticket.</p>
            </div>
            <div className="px-6 py-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              
              <div>
                <label className="block text-sm font-medium text-stone-700">Prioridad</label>
                <div className="mt-1">
                  <select
                    className="block w-full rounded-md border-stone-300 py-2 px-3 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 sm:text-sm"
                    value={selectedPrioridad}
                    onChange={e => setSelectedPrioridad(Number(e.target.value))}
                  >
                    <option value="">Seleccionar...</option>
                    {prioridades?.map(p => (
                      <option key={p.id_prioridad} value={p.id_prioridad}>{p.nombre_prioridad}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700">Categoría</label>
                <div className="mt-1">
                  <select
                    className="block w-full rounded-md border-stone-300 py-2 px-3 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 sm:text-sm"
                    value={selectedCategoria}
                    onChange={e => {
                      setSelectedCategoria(Number(e.target.value));
                      setSelectedTecnico(''); // Reset técnico al cambiar de categoría
                    }}
                  >
                    <option value="">Seleccionar...</option>
                    {categorias?.map(c => (
                      <option key={c.id_categoria} value={c.id_categoria}>
                        {c.nombre_categoria.charAt(0).toUpperCase() + c.nombre_categoria.slice(1).toLowerCase()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700">Asignar Técnico</label>
                <div className="mt-1">
                  <select
                    className="block w-full rounded-md border-stone-300 py-2 px-3 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 sm:text-sm"
                    value={selectedTecnico}
                    onChange={e => setSelectedTecnico(e.target.value)}
                    disabled={!selectedCategoria}
                  >
                    <option value="">{selectedCategoria ? 'Seleccionar técnico...' : 'Elige una categoría primero'}</option>
                    {tecnicos.map(t => (
                      <option key={t.uuid} value={t.uuid}>{t.nombre} {t.apellido}</option>
                    ))}
                  </select>
                </div>
              </div>

            </div>
            <div className="border-t border-stone-200 bg-stone-50 px-6 py-4 flex justify-end space-x-3">
              <Button 
                onClick={() => navigate(-1)} 
                className="!bg-white !text-stone-700 !border !border-stone-300 hover:!bg-stone-50"
                disabled={isSaving}
              >
                Cancelar
              </Button>
              <Button 
                onClick={handleGuardarCambios} 
                disabled={isSaving || (!selectedPrioridad && !selectedCategoria && !selectedTecnico)}
              >
                {isSaving ? 'Guardando...' : 'Guardar Cambios'}
              </Button>
            </div>
          </div>
        )}

        {/* Sección del Técnico: Iniciar Trabajo */}
        {showIniciarTrabajo && (
          <div className="mt-8 overflow-hidden rounded-lg border border-sky-200 bg-sky-50 shadow-sm">
            <div className="border-b border-sky-200 px-6 py-4">
              <h2 className="text-lg font-medium text-sky-900">Iniciar Trabajo</h2>
              <p className="text-sm text-sky-700">Cambia el estado del ticket a "En Proceso" para indicar que has comenzado a trabajar en él.</p>
            </div>
            <div className="px-6 py-6 flex justify-end">
              <Button onClick={handleIniciarTrabajo} disabled={isUpdating} className="!bg-sky-600 hover:!bg-sky-700 !text-white">
                {isUpdating ? 'Procesando...' : 'Comenzar a Trabajar (En Proceso)'}
              </Button>
            </div>
          </div>
        )}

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
      {feedbackModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-sm transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
            <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${feedbackModal.type === 'success' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
              {feedbackModal.type === 'success' ? (
                <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
            </div>
            <h3 className="text-center text-xl font-medium leading-6 text-stone-900">
              {feedbackModal.type === 'success' ? '¡Éxito!' : 'Aviso'}
            </h3>
            <div className="mt-3">
              <p className="text-center text-sm text-stone-500">
                {feedbackModal.message}
              </p>
            </div>
            <div className="mt-6 flex justify-center">
              <Button onClick={() => setFeedbackModal({ ...feedbackModal, show: false })}>
                Entendido
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
