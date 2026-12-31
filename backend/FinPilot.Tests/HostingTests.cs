using System.Net;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using FinPilot.Api;
using FinPilot.Api.Data;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Xunit;

public class HostingTests
{
    internal static void ConfigureSecrets(IWebHostBuilder builder)
    {
        using var key = RSA.Create(2048);
        var request = new CertificateRequest("CN=Test", key, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
        using var cert = request.CreateSelfSigned(DateTimeOffset.UtcNow.AddMinutes(-5), DateTimeOffset.UtcNow.AddDays(1));
        var password = Guid.NewGuid().ToString();
        builder.UseSetting("DataProtection:CertificateBase64",Convert.ToBase64String(cert.Export(X509ContentType.Pfx,password)));
        builder.UseSetting("DataProtection:CertificatePassword",password);
        builder.UseSetting("Mail:PublicOrigin","https://localhost");
        builder.UseSetting("Mail:From","test@example.org");
        builder.UseSetting("Mail:ResendApiKey",Guid.NewGuid().ToString());
    }

    [Fact]
    public void StagingChecksTargetAndRequiresEncryptedConnection()
    {
        var config = new ConfigurationManager
        {
            ["PGHOST"]="db.railway.internal", ["PGDATABASE"]="pundo_staging", ["PGUSER"]="test",
            ["PGPASSWORD"]=Guid.NewGuid()+";dummy", ["Staging:ExpectedHost"]="db.railway.internal",
            ["Staging:ExpectedDatabase"]="pundo_staging"
        };
        var db = Hosting.Database(config,true);
        Assert.Equal(config["PGPASSWORD"],db.Password);
        config["PGDATABASE"]="other";
        Assert.Throws<InvalidOperationException>(()=>Hosting.Database(config,true));
        config["ConnectionStrings:DefaultConnection"]="Host=db.railway.internal;Database=pundo_staging;SSL Mode=Disable";
        Assert.Throws<InvalidOperationException>(()=>Hosting.Database(config,true));
        Assert.Throws<InvalidOperationException>(()=>Hosting.ProxyOptions("0.0.0.0/0"));
        Assert.Throws<InvalidOperationException>(()=>Hosting.ProxyOptions("::/0"));
        Assert.Throws<InvalidOperationException>(()=>Hosting.ProxyOptions(""));
    }

    [Fact]
    public async Task TrustedEdgeOnlyAndNoStagingCors()
    {
        await using var app = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Staging");
            ConfigureSecrets(builder);
            builder.UseSetting("ConnectionStrings:DefaultConnection","Host=test;Database=pundo_staging;SSL Mode=Require");
            builder.UseSetting("Staging:ExpectedDatabase","pundo_staging");
            builder.UseSetting("Staging:ExpectedHost","test");
            builder.UseSetting("Proxy:TrustedPeers","192.0.2.1");
            var name=Guid.NewGuid().ToString();
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<IDbContextOptionsConfiguration<ApplicationDbContext>>();
                services.AddDbContext<ApplicationDbContext>(o => o.UseInMemoryDatabase(name));
            });
        });
        var server=app.Server;
        async Task<int> Status(string peer,string host,string path) {
            var received=await server.SendAsync(context=>{
                context.Connection.RemoteIpAddress=IPAddress.Parse(peer);
                context.Request.Host=new(host);
                context.Request.Path=path;
                context.Request.Scheme="http";
                context.Request.Method="GET";
                context.Request.Headers["X-Real-IP"]="198.51.100.9";
                context.Request.Headers["X-Forwarded-Proto"]="https";
                context.Request.Headers["Origin"]="http://localhost:8081";
            });
            Assert.False(received.Response.Headers.ContainsKey("Access-Control-Allow-Origin"));
            return received.Response.StatusCode;
        }
        Assert.Equal(400,await Status("192.0.2.2","localhost","/api/auth/me"));
        Assert.Equal(400,await Status("192.0.2.1","wrong.example","/api/auth/me"));
        Assert.Equal(401,await Status("192.0.2.1","localhost","/api/auth/me"));
        Assert.Equal(200,await Status("192.0.2.2","healthcheck.railway.app","/health"));
        Assert.Equal(400,await Status("192.0.2.1","healthcheck.railway.app","/api/auth/me"));
        app.Services.GetRequiredService<IDataProtectionProvider>().CreateProtector("test").Protect("test value");
        using var scope=app.Services.CreateScope();
        var db=scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Contains("encryptedSecret", (await db.DataProtectionKeys.FirstAsync()).Xml);
    }
}
