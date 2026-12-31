# Local Docker smoke test. A new private network namespace, no published ports and no live mail.
$ErrorActionPreference = 'Stop'
$service = 'pundo-beta-check-' + [guid]::NewGuid().ToString('N')
$api = "$service-api"
$image = 'pundo-api:beta-local'
$env:PGPASSWORD = [guid]::NewGuid().ToString('N')
$env:POSTGRES_PASSWORD = $env:PGPASSWORD
$env:DataProtection__CertificatePassword = [guid]::NewGuid().ToString('N')
$env:Mail__ResendApiKey = [guid]::NewGuid().ToString('N')
function Invoke-TestDocker {
    & docker @args
    if ($LASTEXITCODE -ne 0) { throw 'Docker test operation failed.' }
}
function Read-TestResponse([string]$path, [string]$expected) {
    $request = "exec 3<>/dev/tcp/127.0.0.1/9187; printf 'GET $path HTTP/1.1\r\nHost: healthcheck.railway.app\r\nConnection: close\r\n\r\n' >&3; head -1 <&3"
    for ($i=0; $i -lt 20; $i++) {
        Start-Sleep -Seconds 1
        $status = docker exec $service bash -c $request 2>$null
        if ($status -like "HTTP/1.1 $expected*") { Write-Output "$path $expected"; return }
    }
    throw "Health probe failed for $path."
}
try {
    $start = 'openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=localhost -keyout /tmp/pg.key -out /tmp/pg.crt 2>/dev/null; chown postgres /tmp/pg.key; chmod 600 /tmp/pg.key; exec docker-entrypoint.sh postgres -c ssl=on -c ssl_cert_file=/tmp/pg.crt -c ssl_key_file=/tmp/pg.key'
    Invoke-TestDocker run --rm -d --network none --name $service -e POSTGRES_PASSWORD -e POSTGRES_DB=pundo_staging postgres:17 bash -ec $start | Out-Null
    for ($i=0; $i -lt 30; $i++) {
        docker exec $service pg_isready -h 127.0.0.1 -U postgres -d pundo_staging | Out-Null
        if ($LASTEXITCODE -eq 0) { break }
        Start-Sleep -Seconds 1
    }
    $cert = 'openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=test -keyout /tmp/dp.key -out /tmp/dp.crt 2>/dev/null; openssl pkcs12 -export -inkey /tmp/dp.key -in /tmp/dp.crt -passout env:DataProtection__CertificatePassword | base64 -w0'
    $env:DataProtection__CertificateBase64 = Invoke-TestDocker exec -e DataProtection__CertificatePassword $service bash -ec $cert
    $common = @('--rm','--network',"container:$service",'-e','ASPNETCORE_ENVIRONMENT=Staging',
        '-e','PGHOST=127.0.0.1','-e','PGDATABASE=pundo_staging','-e','PGUSER=postgres','-e','PGPASSWORD',
        '-e','Staging__ExpectedHost=127.0.0.1','-e','Staging__ExpectedDatabase=pundo_staging')
    $runtime = @('-e','PORT=9187','-e','Proxy__TrustedPeers=127.0.0.1','-e','Mail__PublicOrigin=https://api.example.org',
        '-e','Mail__From=test@example.org','-e','Mail__ResendApiKey','-e','DataProtection__CertificatePassword',
        '-e','DataProtection__CertificateBase64')
    1..2 | ForEach-Object { Invoke-TestDocker run @common $image dotnet FinPilot.Api.dll --migrate }
    1..2 | ForEach-Object {
        Invoke-TestDocker run @common @runtime -d --name $api $image | Out-Null
        Read-TestResponse '/health' '200'
        Read-TestResponse '/health/ready' '200'
        Invoke-TestDocker stop $api | Out-Null
        $sql = 'SELECT count(*) FROM "DataProtectionKeys" WHERE "Xml" LIKE ''%encryptedSecret%'';'
        $result = $sql | docker exec -i $service psql -U postgres -d pundo_staging -At
        if ($result -ne '1') { throw 'Expected one persisted encrypted key.' }
    }
    Write-Output 'Repeated migrations, staging readiness and encrypted key reuse passed.'
} finally {
    foreach ($container in $api,$service) {
        if ((docker ps -q --filter "name=^/$container$")) { docker stop $container | Out-Null }
    }
}
