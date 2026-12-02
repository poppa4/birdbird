/* POST /api/err – a script error or a file that did not load on a page; see functions/_lib/stats.js */
import { endpoint } from '../_lib/api.js';
import { errReport } from '../_lib/stats.js';
export const onRequest = endpoint({ POST: errReport });
