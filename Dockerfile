# 1) Angular -> static files
FROM node:22-alpine AS web
WORKDIR /web
# npm 10.9 crashes on Angular 21's peer deps ("edgesOut"), so use the npm version pinned in package.json
RUN npm install -g npm@11.21.3
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npx ng build --configuration production

# 2) ASP.NET Core API
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /src
COPY src/Finance.Api/Finance.Api.csproj src/Finance.Api/
RUN dotnet restore src/Finance.Api/Finance.Api.csproj
COPY src/ src/
RUN dotnet publish src/Finance.Api/Finance.Api.csproj -c Release -o /app --no-restore

# 3) Runtime: one container serves both the API and the Angular files
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=api /app ./
COPY --from=web /web/dist/finance-web/browser ./wwwroot
# /data is a named volume; creating it here gives the non-root "app" user ownership of the new volume
RUN mkdir -p /data && chown app:app /data
ENV ASPNETCORE_HTTP_PORTS=8080 \
    ASPNETCORE_FORWARDEDHEADERS_ENABLED=true \
    DATA_DIR=/data \
    DOTNET_gcServer=0 \
    TZ=Asia/Ho_Chi_Minh
USER app
EXPOSE 8080
ENTRYPOINT ["dotnet", "Finance.Api.dll"]
