# syntax=docker/dockerfile:1
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY backend/FinPilot.Api/FinPilot.Api.csproj ./
RUN dotnet restore FinPilot.Api.csproj
COPY backend/FinPilot.Api/*.cs ./
COPY backend/FinPilot.Api/Data/*.cs ./Data/
COPY backend/FinPilot.Api/Models/*.cs ./Models/
COPY backend/FinPilot.Api/Migrations/*.cs ./Migrations/
COPY backend/FinPilot.Api/Catalog/*.json ./Catalog/
RUN dotnet publish FinPilot.Api.csproj -c Release --no-restore -o /out \
    -p:UseAppHost=false -p:DebugType=None -p:DebugSymbols=false \
    && rm -rf /out/Catalog

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /out/ ./
USER $APP_UID
EXPOSE 8080
CMD ["dotnet", "FinPilot.Api.dll"]
