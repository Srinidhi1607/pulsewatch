import {env} from 'cloudflare:workers';
export function database(){if(!env.DB)throw Error('Storage unavailable');return env.DB}
export function mutationAllowed(r:Request){const origin=r.headers.get('origin');return !origin||origin===new URL(r.url).origin}
