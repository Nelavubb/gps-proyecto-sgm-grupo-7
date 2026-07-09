import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTicket, useUpdateTicketStatus, useUpdateTicketPriority, useUpdateTicketCategory, useAssignTecnico } from '../hooks/useTicket';
import { usePrioridades } from '../hooks/usePrioridades';
import { useCategorias } from '../hooks/useCategorias';
import { useTecnicos } from '../hooks/useTecnicosPorCategoria';
import { useEstados } from '../hooks/useEstados';
import { useAuthStore } from '../store/authStore';
import Icon from '../components/Icon';
import Button from '../components/Button';
import { ticketService } from '../services/ticketService';
import { assetUrl } from '../lib/assets';
import { getEstadoStyle } from '../lib/estadoStyle';
import { getTimeRemaining } from '../utils/dateFormatter';

export default function TicketDetailPage() {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const { data: ticket, isLoading, isError } = useTicket(uuid || '');
  const { data: estados } = useEstados();
  const { mutate: updateStatus, isPending: isUpdating } = useUpdateTicketStatus();
  const { user } = useAuthStore();

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';
  const [selectedPrioridad, setSelectedPrioridad] = useState<number | ''>('');
  const [selectedCategorias, setSelectedCategorias] = useState<number[]>([]);
  const [selectedTecnicos, setSelectedTecnicos] = useState<string[]>([]);
  const [feedbackModal, setFeedbackModal] = useState<{ show: boolean, message: string, type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });
  const [hasInitializedAdminFields, setHasInitializedAdminFields] = useState(false);
  const [adminValidacionComentario, setAdminValidacionComentario] = useState('');
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  // Evidencias drag & drop
  const [archivos, setArchivos] = useState<File[]>([]);
  const [evidenciaError, setEvidenciaError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB
  const MAX_FILES = 10;

  const agregarArchivos = (seleccionados: File[]) => {
    const validos = seleccionados.filter(
      (f) =>
        (f.type.startsWith('image/') || f.type.startsWith('video/')) &&
        f.size <= MAX_FILE_BYTES,
    );
    const errores: string[] = [];
    if (validos.length < seleccionados.length) {
      errores.push('Solo se aceptan imágenes o videos de hasta 10MB.');
    }
    const espacioLibre = Math.max(0, MAX_FILES - archivos.length);
    const aAgregar = validos.slice(0, espacioLibre);
    if (validos.length > espacioLibre) {
      errores.push(`Máximo ${MAX_FILES} archivos permitidos.`);
    }
    setEvidenciaError(errores.length > 0 ? errores.join(' ') : null);
    if (aAgregar.length > 0) {
      setArchivos((prev) => [...prev, ...aAgregar]);
    }
  };

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    agregarArchivos(Array.from(e.target.files ?? []));
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    agregarArchivos(Array.from(e.dataTransfer.files ?? []));
  };

  const removeArchivo = (idx: number) => {
    setEvidenciaError(null);
    setArchivos((prev) => prev.filter((_, i) => i !== idx));
  };

  const formatHistorialValue = (value: string | null) => {
    if (!value) return '';
    return value.replace(/EnProceso/g, 'En Proceso').replace(/Por_Validar/g, 'Por Validar');
  };

  const formatAccion = (accion: string) => {
    switch (accion) {
      case 'CAMBIO_ESTADO': return 'Asignar Estado';
      case 'CAMBIO_CATEGORIA': return 'Asignar Categoría';
      case 'ASIGNACION_TECNICO': return 'Asignación Técnico';
      case 'CAMBIO_PRIORIDAD': return 'Asignar Prioridad';
      case 'CREACION_TICKET': return 'Creación Ticket';
      default: return accion;
    }
  };

  useEffect(() => {
    if (ticket && isAdmin && !hasInitializedAdminFields) {
      setTimeout(() => {
        if (ticket.prioridad) setSelectedPrioridad(ticket.prioridad.id_prioridad);
        // Todas las categorías actuales del ticket
        setSelectedCategorias(
          ticket.categorias_ticket?.map(ct => ct.id_categoria) ?? [],
        );
        // Todos los técnicos ya asignados (activos) quedan pre-seleccionados
        setSelectedTecnicos(
          ticket.asignaciones
            ?.filter(a => a.estado_asignacion === 'Asignado')
            .map(a => a.tecnico.uuid_usuario) ?? [],
        );
        setHasInitializedAdminFields(true);
      }, 0);
    }
  }, [ticket, isAdmin, hasInitializedAdminFields]);

  const { data: prioridades } = usePrioridades();
  const { data: categorias } = useCategorias();
  const { data: tecnicosData } = useTecnicos();
  // Técnicos con AL MENOS UNA especialidad entre las categorías seleccionadas (unión / OR).
  const tecnicos = (tecnicosData ?? []).filter((t) =>
    t.categorias.some((c) => selectedCategorias.includes(c.id)),
  );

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
    if (selectedCategorias.length > 0) {
      promises.push(updateCategoryAsync({ uuid, data: { ids_categorias: selectedCategorias } }));
    }
    // Solo se asignan técnicos NUEVOS; los ya asignados no se re-asignan (evita duplicados).
    const yaAsignados = new Set(
      ticket?.asignaciones
        ?.filter(a => a.estado_asignacion === 'Asignado')
        .map(a => a.tecnico.uuid_usuario) ?? [],
    );
    for (const uuidTecnico of selectedTecnicos) {
      if (!yaAsignados.has(uuidTecnico)) {
        promises.push(assignTecnicoAsync({ uuid, data: { uuid_tecnico: uuidTecnico } }));
      }
    }

    if (promises.length === 0) {
      setFeedbackModal({ show: true, message: 'No has seleccionado ningún cambio para guardar.', type: 'error' });
      return;
    }

    try {
      await Promise.all(promises);
      setShowAdminPanel(false);
      setFeedbackModal({ show: true, message: 'Los cambios se han guardado correctamente.', type: 'success' });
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

  const isFinalizado = ticket?.estado?.es_estado_final;
  const estadoStyle = getEstadoStyle(ticket.estado.nombre_estado);

  // Lógica del Técnico
  // El usuario actual es el técnico asignado si existe una asignación activa (Asignado) hacia su ID.
  const isTecnicoAsignado = user?.role === 'TECNICO' && ticket?.asignaciones?.some(
    a => a.tecnico.id_usuario === user.id && a.estado_asignacion === 'Asignado'
  );

  const showIniciarTrabajo = isTecnicoAsignado && ticket?.estado?.nombre_estado === 'Asignado';
  const showRegistrarSolucion = isTecnicoAsignado && ticket?.estado?.nombre_estado === 'EnProceso';
  const showAdminValidacion = isAdmin && ticket?.estado?.nombre_estado === 'Por_Validar';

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

  const handleRegistrarSolucion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uuid || !estados) return;

    // Find 'Por_Validar' state ID
    const porValidarState = estados.find(e => e.nombre_estado.toLowerCase() === 'por_validar');
    if (!porValidarState) {
      setFeedbackModal({ show: true, message: 'Error: No se encontró el estado "Por Validar" en el sistema.', type: 'error' });
      return;
    }

    setIsUploading(true);

    try {
      if (archivos.length > 0) {
        await ticketService.uploadEvidencias(uuid, archivos);
      }

      updateStatus(
        { uuid, data: { id_estado: porValidarState.id_estado, comentario_cierre: comentario } },
        {
          onSuccess: () => {
            setIsUploading(false);
            setFeedbackModal({ show: true, message: 'Solución registrada correctamente. Redirigiendo...', type: 'success' });
            setTimeout(() => navigate('/tickets'), 2000);
          },
          onError: () => {
            setIsUploading(false);
            setFeedbackModal({ show: true, message: 'Error al registrar la solución.', type: 'error' });
          }
        }
      );
    } catch (err) {
      console.error('Error al subir la evidencia:', err);
      setIsUploading(false);
      setFeedbackModal({ show: true, message: 'Error al subir la evidencia. Inténtalo de nuevo.', type: 'error' });
    }
  };

  const handleValidarTicket = (aprobado: boolean) => {
    if (!uuid || !estados) return;

    const targetStateName = aprobado ? 'Finalizado' : 'EnProceso';
    const targetState = estados.find(e => e.nombre_estado === targetStateName);

    if (!targetState) {
      setFeedbackModal({ show: true, message: `Error: No se encontró el estado "${targetStateName}" en el sistema.`, type: 'error' });
      return;
    }

    updateStatus(
      { uuid, data: { id_estado: targetState.id_estado, comentario_cierre: adminValidacionComentario } },
      {
        onSuccess: () => {
          setFeedbackModal({ show: true, message: `Ticket ${aprobado ? 'finalizado' : 'devuelto a En Proceso'} correctamente.`, type: 'success' });
          setAdminValidacionComentario('');
        },
        onError: () => {
          setFeedbackModal({ show: true, message: 'Error al actualizar el estado del ticket.', type: 'error' });
        }
      }
    );
  };

  const tecnicoValidacionHistory = ticket?.historial?.find(h => h.accion === 'CAMBIO_ESTADO' && h.valor_nuevo?.includes('Por_Validar'));
  const tecnicoExplicacion = tecnicoValidacionHistory?.valor_nuevo?.split('- Nota: ')[1] || 'El técnico no adjuntó una explicación en el último envío.';

  const isCritica = ticket?.prioridad?.nombre_prioridad?.toUpperCase() === 'CRITICA';
  const isPendiente = ticket?.estado?.nombre_estado?.toUpperCase() === 'PENDIENTE' || ticket?.prioridad?.nombre_prioridad?.toUpperCase() === 'PENDIENTE';
  const showSla = !isPendiente && ticket?.estado?.nombre_estado !== 'Finalizado' && ticket?.estado?.nombre_estado !== 'Por_Validar';
  const slaInfo = getTimeRemaining(ticket?.fecha_vencimiento_sla || null);

  return (
    <>
      <div className="min-h-screen bg-stone-100">
        <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center text-sm font-medium text-stone-500 hover:text-stone-700"
            >
              <Icon name="chevron-left" className="mr-1 h-4 w-4" />
              Volver
            </button>
            {isAdmin && !isFinalizado && (
              <button
                onClick={() => setShowAdminPanel(true)}
                className="flex items-center gap-2 rounded bg-emerald-700 px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-emerald-800"
              >
                <Icon name="shield" className="h-4 w-4" />
                Panel de Administración
              </button>
            )}
          </div>

          {isCritica && showSla && (
            <div className="mb-6 overflow-hidden rounded-lg border border-red-400 bg-red-50 p-4 shadow-[0_0_15px_rgba(239,68,68,0.4)] animate-pulse">
              <div className="flex items-center">
                <Icon name="alert-triangle" className="h-6 w-6 text-red-600 mr-3" />
                <div>
                  <h3 className="text-sm font-bold text-red-800">MODO EMERGENCIA ACTIVO</h3>
                  <p className="text-sm text-red-700 mt-1">
                    Este ticket tiene un SLA crítico de 2 horas. Requiere atención inmediata.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
            {/* Header del Ticket */}
            <div className="border-b border-stone-200 px-6 py-5">
              <div className="flex items-center justify-between">
                <h1 className="text-xl font-bold text-stone-900">{ticket.titulo}</h1>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium ${estadoStyle.badge}`}
                >
                  <span className={`h-2 w-2 rounded-full ${estadoStyle.dot}`} />
                  {estadoStyle.label}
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
                    <p className="mt-1 text-sm text-stone-900">{ticket.ubicacion?.nombre || ticket.ubicacion_texto || 'No especificada'}</p>
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-stone-500">Prioridad</h3>
                    <p className="mt-1 text-sm text-stone-900">{ticket.prioridad.nombre_prioridad}</p>
                  </div>

                  {showSla && ticket.fecha_vencimiento_sla && (
                    <div>
                      <h3 className="text-sm font-medium text-stone-500">Vencimiento SLA</h3>
                      <div className="mt-1 flex items-center gap-1.5">
                        <Icon name="clock" className={`h-4 w-4 ${slaInfo.colorClass}`} />
                        <span className={`text-sm ${slaInfo.colorClass}`}>
                          {slaInfo.text} <span className="font-normal text-stone-500">({slaInfo.exactDate})</span>
                        </span>
                      </div>
                    </div>
                  )}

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

              {/* Evidencias del ticket */}
              {ticket.evidencias && ticket.evidencias.length > 0 && (
                <div className="mt-6 border-t border-stone-200 pt-6">
                  <h3 className="text-sm font-medium text-stone-500">Evidencias</h3>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {ticket.evidencias.map((ev) => (
                      <a
                        key={ev.id_evidencia}
                        href={assetUrl(ev.url_archivo)}
                        target="_blank"
                        rel="noreferrer"
                        className="relative block h-24 w-24 overflow-hidden rounded-md border border-stone-200 transition-opacity hover:opacity-90"
                      >
                        {ev.tipo_evidencia === 'Imagen' ? (
                          <img
                            src={assetUrl(ev.url_archivo)}
                            alt="Evidencia"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-stone-50">
                            <span className="text-xs font-medium text-stone-500">
                              {ev.tipo_evidencia}
                            </span>
                          </div>
                        )}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Panel de Administración (modal / pop up) */}
          {isAdmin && !isFinalizado && showAdminPanel && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
              onClick={() => setShowAdminPanel(false)}
            >
              <div
                className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between border-b border-stone-200 bg-stone-50 px-6 py-4">
                  <div>
                    <h2 className="text-lg font-medium text-stone-900">Panel de Administración</h2>
                    <p className="text-sm text-stone-500">Asigna prioridad, categoría y técnico a este ticket.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAdminPanel(false)}
                    className="text-2xl leading-none text-stone-400 hover:text-stone-600"
                    aria-label="Cerrar"
                  >
                    ×
                  </button>
                </div>
                <div className="px-6 py-6 space-y-6">

                  {/* Prioridad (única) */}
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

                  {/* Categorías (varias) */}
                  <div>
                    <label className="block text-sm font-medium text-stone-700">Categorías</label>
                    <div className="mt-1 grid grid-cols-1 gap-2 rounded-md border border-stone-300 p-3 sm:grid-cols-2">
                      {categorias?.map(c => {
                        const checked = selectedCategorias.includes(c.id_categoria);
                        return (
                          <label key={c.id_categoria} className="flex cursor-pointer items-center gap-2 text-sm text-stone-700">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedCategorias(prev =>
                                  checked
                                    ? prev.filter(id => id !== c.id_categoria)
                                    : [...prev, c.id_categoria],
                                )
                              }
                              className="h-4 w-4 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
                            />
                            {c.nombre_categoria.charAt(0).toUpperCase() + c.nombre_categoria.slice(1).toLowerCase()}
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Técnicos (varios, filtrados por las categorías elegidas) */}
                  <div>
                    <label className="block text-sm font-medium text-stone-700">Asignar Técnicos</label>
                    {selectedCategorias.length === 0 ? (
                      <p className="mt-1 text-sm text-stone-400">Elige una o más categorías primero.</p>
                    ) : tecnicos.length === 0 ? (
                      <p className="mt-1 text-sm text-stone-400">No hay técnicos con especialidad en las categorías elegidas.</p>
                    ) : (
                      <div className="mt-1 grid grid-cols-1 gap-2 rounded-md border border-stone-300 p-3 sm:grid-cols-2">
                        {tecnicos.map(t => {
                          const checked = selectedTecnicos.includes(t.uuid);
                          return (
                            <label key={t.uuid} className="flex cursor-pointer items-center gap-2 text-sm text-stone-700">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setSelectedTecnicos(prev =>
                                    checked
                                      ? prev.filter(u => u !== t.uuid)
                                      : [...prev, t.uuid],
                                  )
                                }
                                className="h-4 w-4 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
                              />
                              {t.nombre} {t.apellido}
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                </div>
                <div className="border-t border-stone-200 bg-stone-50 px-6 py-4 flex justify-end space-x-3">
                  <Button
                    onClick={() => setShowAdminPanel(false)}
                    className="!bg-white !text-stone-700 !border !border-stone-300 hover:!bg-stone-50"
                    disabled={isSaving}
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleGuardarCambios}
                    disabled={isSaving || (!selectedPrioridad && selectedCategorias.length === 0 && selectedTecnicos.length === 0)}
                  >
                    {isSaving ? 'Guardando...' : 'Guardar Cambios'}
                  </Button>
                </div>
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
                  {isUpdating ? 'Procesando...' : 'Comenzar a Trabajar'}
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

                  {/* Subida de foto de evidencia */}
                  <div>
                    <label className="block text-sm font-medium text-stone-700">Evidencia (Opcional)</label>
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`mt-2 flex justify-center rounded-lg border border-dashed px-6 py-10 transition-colors ${
                        isDragging
                          ? 'border-emerald-500 bg-emerald-50'
                          : 'border-stone-300 bg-white'
                      }`}
                    >
                      <div className="text-center">
                        <svg
                          className="mx-auto h-10 w-10 text-stone-400"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M1.5 6a2.25 2.25 0 012.25-2.25h16.5A2.25 2.25 0 0122.5 6v12a2.25 2.25 0 01-2.25 2.25H3.75A2.25 2.25 0 011.5 18V6zM3 16.06V18c0 .414.336.75.75.75h16.5A.75.75 0 0021 18v-1.94l-2.69-2.689a1.5 1.5 0 00-2.12 0l-.88.879.97.97a.75.75 0 11-1.06 1.06l-5.16-5.159a1.5 1.5 0 00-2.12 0L3 16.061zm10.125-7.81a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                        <div className="mt-4 flex text-sm leading-6 text-stone-600 justify-center">
                          <label
                            htmlFor="file-upload"
                            className="relative cursor-pointer rounded-md bg-white font-semibold text-emerald-600 focus-within:outline-none hover:text-emerald-500"
                          >
                            <span>Sube archivos</span>
                            <input
                              id="file-upload"
                              name="file-upload"
                              type="file"
                              className="sr-only"
                              multiple
                              accept="image/*,video/*"
                              onChange={handleFilesChange}
                            />
                          </label>
                          <p className="pl-1">o arrastra y suelta</p>
                        </div>
                        <p className="text-xs leading-5 text-stone-500">
                          PNG, JPG, MP4 hasta 10MB · máximo {MAX_FILES} archivos
                        </p>
                      </div>
                    </div>

                    {evidenciaError && (
                      <p className="mt-2 text-sm text-red-600">{evidenciaError}</p>
                    )}

                    {archivos.length > 0 && (
                      <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                        {archivos.map((file, idx) => (
                          <li key={`${file.name}-${idx}`} className="relative group">
                            <div className="h-24 w-full overflow-hidden rounded-md border border-stone-200 bg-stone-50">
                              {file.type.startsWith('image/') ? (
                                <img
                                  src={URL.createObjectURL(file)}
                                  alt={file.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center px-1 text-center text-xs text-stone-500">
                                  {file.name}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeArchivo(idx)}
                              className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-100 text-red-600 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 hover:bg-red-200"
                              title="Eliminar archivo"
                            >
                              <Icon name="x" className="h-4 w-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" disabled={isUpdating || isUploading || !comentario.trim()}>
                      {isUpdating || isUploading ? 'Enviando...' : 'Enviar para Validación'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Panel para que Admin valide el trabajo */}
          {showAdminValidacion && (
            <div className="mt-8 overflow-hidden rounded-lg border border-purple-200 bg-purple-50 shadow-sm">
              <div className="border-b border-purple-200 px-6 py-4">
                <h2 className="text-lg font-medium text-purple-900">Validación de Trabajo</h2>
                <p className="text-sm text-purple-700">El técnico ha reportado la finalización del trabajo. Revisa el historial y confirma el cierre o devuelve el ticket.</p>
              </div>
              <div className="px-6 py-6">
                <div className="mb-6 rounded-md bg-white p-4 border border-purple-100 shadow-sm">
                  <h3 className="text-sm font-medium text-stone-900 mb-2">Explicación del Técnico:</h3>
                  <p className="text-sm text-stone-600 whitespace-pre-wrap">{tecnicoExplicacion}</p>

                  {ticket.evidencias && ticket.evidencias.length > 0 && (
                    <div className="mt-4">
                      <h3 className="text-sm font-medium text-stone-900 mb-2">Evidencia Adjunta:</h3>
                      <div className="flex flex-wrap gap-4">
                        {ticket.evidencias.map(ev => (
                          <a key={ev.id_evidencia} href={assetUrl(ev.url_archivo)} target="_blank" rel="noreferrer" className="relative block h-24 w-24 overflow-hidden rounded-md border border-stone-200">
                            {ev.tipo_evidencia === 'Imagen' ? (
                              <img src={assetUrl(ev.url_archivo)} alt="Evidencia" className="h-full w-full object-cover hover:opacity-75 transition-opacity" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-stone-50 hover:bg-stone-100 transition-colors">
                                <span className="text-xs font-medium text-stone-500">{ev.tipo_evidencia}</span>
                              </div>
                            )}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="space-y-6">
                  <div>
                    <label htmlFor="adminComentario" className="block text-sm font-medium text-stone-700">
                      Comentario de validación (Opcional)
                    </label>
                    <div className="mt-1">
                      <textarea
                        id="adminComentario"
                        name="adminComentario"
                        rows={3}
                        className="block w-full rounded-md border-stone-300 p-3 shadow-sm focus:border-purple-500 focus:ring-purple-500 sm:text-sm"
                        placeholder="Explica por qué apruebas o rechazas el trabajo..."
                        value={adminValidacionComentario}
                        onChange={(e) => setAdminValidacionComentario(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row justify-end gap-3">
                    <button
                      type="button"
                      disabled={isUpdating || (!adminValidacionComentario.trim() && false)}
                      onClick={() => handleValidarTicket(false)}
                      className="inline-flex justify-center rounded-md border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 shadow-sm hover:bg-stone-50 focus:outline-none focus:ring-2 focus:ring-stone-500 focus:ring-offset-2 disabled:opacity-50"
                    >
                      Devolver a Técnico
                    </button>
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleValidarTicket(true)}
                      className="inline-flex justify-center rounded-md border border-transparent bg-purple-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50"
                    >
                      Aprobar y Finalizar
                    </button>
                  </div>
                </div>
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
                                  {formatAccion(h.accion)}: <span className="font-medium text-stone-900">{formatHistorialValue(h.valor_nuevo)}</span>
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
