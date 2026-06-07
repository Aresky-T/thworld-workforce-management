package com.thworld.scheduling_service.service.apiconnection;


import com.thworld.grpc.entity.v1.ApiConnection;

import java.util.List;

public interface ApiConnectionGrpcService {

    List<ApiConnection> getAll();

    List<ApiConnection> getAllByService(String service);

}
