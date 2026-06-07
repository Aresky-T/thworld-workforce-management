import BaseServiceApi from '@/apis/services';

export interface UserResponse {
    username: string;
    fullName: string | null;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
    status: string;
    createdAt: string,
    createdBy: string,
    modifiedAt: string | null,
    modifiedBy: string | null,
    groups: [
        {
            id: string;
            code: string;
            name: string;
            status: string;
        }
    ]
}

export class ServiceApi extends BaseServiceApi {
    constructor() {
        super();
    }
};