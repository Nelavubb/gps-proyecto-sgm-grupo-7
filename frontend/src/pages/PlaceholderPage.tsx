interface PlaceholderPageProps {
  title: string;
}

/**
 * Página temporal para secciones aún no implementadas.
 * Reemplázala por la página real cuando esté lista.
 */
export default function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <div className="mx-auto max-w-2xl rounded-md border border-stone-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-stone-900">{title}</h1>
      <p className="mt-2 text-sm text-stone-500">
        Sección en construcción. Esta página será implementada en próximas
        iteraciones.
      </p>
    </div>
  );
}
