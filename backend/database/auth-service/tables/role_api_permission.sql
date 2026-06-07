-- Role Permissions Mapping (Phân quyền api cho nhóm NSD)
DROP TABLE IF EXISTS role_api_permission;
CREATE TABLE IF NOT EXISTS role_api_permission
(
    group_id          UUID NOT NULL,
    api_connection_id UUID NOT NULL,
    PRIMARY KEY (group_id, api_connection_id),
    CONSTRAINT fk_role_api_permission_on_group_id
    FOREIGN KEY (group_id) REFERENCES groups (id) ON DELETE CASCADE,
    CONSTRAINT fk_role_api_permission_on_api_connection_id
    FOREIGN KEY (api_connection_id) REFERENCES api_connections (id) ON DELETE CASCADE
);

INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('5e3f8ca7-bf89-4bd7-8da5-3e7cbea595e2', 'ee2dde3e-4d47-4a7c-81a5-cc74e768c0ce');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('14419767-e999-43ca-9172-94ca2cb8fc76', 'ee2dde3e-4d47-4a7c-81a5-cc74e768c0ce');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('14419767-e999-43ca-9172-94ca2cb8fc76', 'e1081829-6d67-4c0b-8880-c8d735323ffd');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('14419767-e999-43ca-9172-94ca2cb8fc76', 'd02fb6db-587b-45c9-8081-e925c15947d6');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('5e3f8ca7-bf89-4bd7-8da5-3e7cbea595e2', '72db58e8-6937-446c-a6a0-ce348be156d5');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('5e3f8ca7-bf89-4bd7-8da5-3e7cbea595e2', '5302f053-1faa-4d1b-91af-1732bba248ed');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'd02fb6db-587b-45c9-8081-e925c15947d6');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'e1081829-6d67-4c0b-8880-c8d735323ffd');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'ff42b547-8847-4403-a77d-d54578dc52e2');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'd99ff0cb-762b-4e41-8ea0-aab05ff69f50');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '87e23d08-6cfc-42bc-a88d-53d4faded210');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'f5db6f61-c43b-4360-b579-dcbc91d66542');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '639a9da6-e04e-441e-a234-85909fec5178');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '4a9242a9-1be2-4d28-9800-fa143fa3e70a');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '7fa85984-6654-422e-811e-d89d4878d2f9');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'd980367c-96c9-4266-82f8-02ff49e52b14');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '871756ab-c27c-4595-a162-e1938f29b583');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '93e37a7e-f61b-46c9-a179-f1050fa4f276');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'efd4afa4-ae46-4f20-8940-125cf1ed8bb3');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '6d8d2133-7b10-4c4d-8bb4-7c0ab11042f6');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '7ff81d1f-c9cf-4f15-a9e9-cf516e1e23f7');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '0221c6fe-0ff4-46d7-8d3b-9126ee1fd754');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'cff7638c-81fe-4e56-bc8a-d5e46bbcfd0b');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '7e6ad66b-e5cd-4298-a16b-d264cef7a37e');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '92076019-40e4-417f-bd83-cc9f877ccd97');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'aa5cccfb-c48b-4e9d-96ec-c3f5526a0456');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'f2369e8f-77bd-46fb-bfcc-a38a99581ae7');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'dc1351bd-ce9d-440f-ac38-862c339a5b61');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '719a912a-6072-4072-ad73-d55714bec1aa');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '03c80703-e5b5-4b76-8b2a-08af466762c8');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '6c3a43ac-78a9-41fb-be85-12b55c9dcda5');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'd79bd7fb-2d52-4c3d-9d63-ebe147a09a2e');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'dee63762-a87c-4166-813c-90d1bd85702d');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '185d9362-d0a0-4fc4-adf4-e9a0a6fb11e9');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '2acdf9c9-f072-4dc1-b315-ba2b5e381d1b');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '576be19c-6001-4f8e-a54a-2343d3f42dec');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '1af20e4a-2fe6-44c9-be99-a1508ad6bcaa');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '15d7d2cc-d34f-415c-a0c7-c22e95bc7e79');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '6dd0d8c2-303e-442d-b63c-6aa7d9acffe0');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '4477b17b-cabb-4cc5-abf0-15750e973d32');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'e9b21028-59a2-4ce4-9a4e-0dc1a387ae5c');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'a1228684-549c-4928-80ce-25328e72f3b7');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '7409d083-5b52-4967-b825-bbd7c17c92f1');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'a3f3ac33-d55b-4c24-bc31-f6ab3d9e2703');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'a000bfd0-4492-4f31-9715-e40833802283');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '29869fcc-5104-4d3b-b528-0991f2b9be51');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'ec97b58a-df05-4d41-ac13-5a8ff9dfc989');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'b7bee693-7376-40fb-9234-fb726ff57b8b');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '8562f032-7d4e-4ae8-a46e-ff0b3760b8ad');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'c63d696c-2032-4cb8-af69-312f75df5bf1');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'f6e3f703-3999-4670-b92f-1d37e8adfc96');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '152a66ff-0e7e-48da-b216-0534efa6162d');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'f5160e7d-60f5-4553-b136-1c8f38a9af57');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', 'd323b431-763a-4aea-bfde-ad00853f6f14');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '6e068d42-e449-49eb-b5e8-cffd35ad18b8');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '8b8a08e8-bd79-4eb7-aeda-efbaf4e3eb13');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '5a206184-68e0-4709-affe-393b636d3bea');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('5e3f8ca7-bf89-4bd7-8da5-3e7cbea595e2', '509411e7-b788-45a3-8d26-9aaa6fde0af5');
INSERT INTO public.role_api_permission (group_id, api_connection_id) VALUES ('e6e1d0db-6bf6-4af3-ac10-26aa5f305c3b', '432ac4ae-2c39-4ea5-a36a-50c4d7dce662');
