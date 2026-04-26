import { Link, useRouteError } from 'react-router-dom';
import { FullscreenError, ContentError, MissingEntityModal, getErrorMessage } from './shared';

export function RootErrorBoundary() {
  const error = useRouteError();
  const message = getErrorMessage(error);

  return (
    <FullscreenError
      title="Не вдалося завантажити дані"
      message={message}
      action={
        <button
          onClick={() => window.location.reload()}
          className="mt-6 rounded-xl bg-lime-400 px-6 py-3 text-xs font-black uppercase tracking-widest text-zinc-950"
        >
          Спробувати знову
        </button>
      }
    />
  );
}

export function RouteErrorBoundary() {
  const error = useRouteError();
  const message = getErrorMessage(error);

  return (
    <ContentError
      title="Проблема з завантаженням"
      message={message}
      action={
        <button
          onClick={() => window.location.reload()}
          className="mt-6 rounded-xl bg-lime-400 px-6 py-3 text-xs font-black uppercase tracking-widest text-zinc-950"
        >
          Оновити сторінку
        </button>
      }
    />
  );
}

export function DetailModalErrorBoundary() {
  const error = useRouteError();
  const message = getErrorMessage(error);

  return (
    <MissingEntityModal
      title="Не вдалося відкрити картку"
      message={message}
      onClose={() => window.history.back()}
    />
  );
}

export function NotFoundRoute() {
  return (
    <ContentError
      title="Сторінку не знайдено"
      message="Маршрут не існує або був змінений. Повернись на головний екран."
      action={
        <Link
          to="/dashboard"
          className="mt-6 inline-flex rounded-xl bg-lime-400 px-6 py-3 text-xs font-black uppercase tracking-widest text-zinc-950"
        >
          До dashboard
        </Link>
      }
    />
  );
}
