import 'server-only';
import { parseAppOrigin } from './app-origin';

type Handler<Context> = (request: Request, context?: Context) => Response | Promise<Response>;

/** Rejects a state-changing request whose `Origin` is missing or not the application's own. */
export function withSameOrigin<Context>(handler: Handler<Context>): Handler<Context> {
  return (request, context) => {
    if (request.headers.get('origin') !== parseAppOrigin(process.env)) {
      return Response.json({ code: 'origin_not_allowed' }, { status: 403 });
    }
    return handler(request, context);
  };
}
