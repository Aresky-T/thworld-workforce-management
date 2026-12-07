import BaseService from '@/apis/services';
import { authServiceApi } from './services/auth';
import { commonServiceApi } from './services/common';
import { scheduleServiceApi } from './services/schedule';

export type { IdempotentRequestConfig } from '@/apis/services';
export { generateIdempotencyKey, IDEMPOTENCY_HEADER, isIdempotencyError, resolveIdempotencyErrorMessage } from '@/utils/idempotency';
export { getBaseURL, buildQueryParams } from './config';

export default {
    auth: authServiceApi,
    common: commonServiceApi,
    schedule: scheduleServiceApi,
    getAccessToken: () => BaseService.getAccessToken(),
    setAccessToken: (token: string | null) => BaseService.setAccessToken(token),
} as const;