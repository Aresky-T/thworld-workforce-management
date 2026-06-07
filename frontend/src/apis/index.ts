import { authServiceApi } from './services/auth';
import { commonServiceApi } from './services/common';
import { scheduleServiceApi } from './services/schedule';

export { getBaseURL, buildQueryParams } from './config';

export default {
    auth: authServiceApi,
    common: commonServiceApi,
    schedule: scheduleServiceApi,
    setAccessToken: (token: string | null) => {
        authServiceApi.withAccessToken(token);
        commonServiceApi.withAccessToken(token);
        scheduleServiceApi.withAccessToken(token);
    }
} as const;