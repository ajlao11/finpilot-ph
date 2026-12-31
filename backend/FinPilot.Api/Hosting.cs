using System.Net;
using System.Net.Mail;
using System.Security.Cryptography.X509Certificates;
using FinPilot.Api.Data;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace FinPilot.Api;

public static class Hosting
{
    public static string Required(IConfiguration config, string key) =>
        !string.IsNullOrWhiteSpace(config[key]) ? config[key]! :
            throw new InvalidOperationException($"Missing required setting {key}.");

    public static NpgsqlConnectionStringBuilder Database(IConfiguration config, bool staging)
    {
        var supplied = config.GetConnectionString("DefaultConnection");
        var db = !string.IsNullOrWhiteSpace(supplied)
            ? new NpgsqlConnectionStringBuilder(supplied)
            : new NpgsqlConnectionStringBuilder
            {
                Host = Required(config, "PGHOST"), Port = config.GetValue("PGPORT", 5432),
                Database = Required(config, "PGDATABASE"), Username = Required(config, "PGUSER"),
                Password = Required(config, "PGPASSWORD"), SslMode = SslMode.Require
            };
        if (staging && (db.Host != Required(config, "Staging:ExpectedHost") ||
            db.Database != Required(config, "Staging:ExpectedDatabase") ||
            !db.Database.EndsWith("_staging", StringComparison.Ordinal) ||
            string.IsNullOrWhiteSpace(db.Host) || db.Host.Contains(',') ||
            db.SslMode is not (SslMode.Require or SslMode.VerifyCA or SslMode.VerifyFull)))
            throw new InvalidOperationException("Staging requires the approved single host, a dedicated *_staging database and TLS.");
        return db;
    }

    public static void Configure(WebApplicationBuilder builder)
    {
        var config = builder.Configuration;
        if (config["PORT"] is { } port)
        {
            if (!int.TryParse(port, out var n) || n is < 1 or > 65535)
                throw new InvalidOperationException("Invalid PORT.");
            builder.WebHost.ConfigureKestrel(options => options.ListenAnyIP(n));
        }

        if (config["RAILWAY_ENVIRONMENT_ID"] != null && builder.Environment.IsDevelopment())
            throw new InvalidOperationException("Development hosting is forbidden on Railway.");
        if (builder.Environment.IsDevelopment()) return;
        if (string.Equals(config["FORWARDEDHEADERS_ENABLED"], "true", StringComparison.OrdinalIgnoreCase)
            || string.Equals(config["ASPNETCORE_FORWARDEDHEADERS_ENABLED"], "true", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Disable automatic forwarded headers. Configure trusted peers explicitly.");

        var origin = MailOrigin(config);
        if (!MailAddress.TryCreate(Required(config,"Mail:From"),out _))
            throw new InvalidOperationException("Invalid Mail:From.");
        if (string.IsNullOrWhiteSpace(config["Mail:ResendApiKey"]))
        {
            Required(config,"Mail:Host");
            Required(config,"Mail:User");
            Required(config,"Mail:Password");
            if (config.GetValue("Mail:Port",587) is < 1 or > 65535)
                throw new InvalidOperationException("Invalid SMTP port.");
        }
        var peers = config["Proxy:TrustedPeers"];
        if (builder.Environment.IsStaging()) Required(config,"Proxy:TrustedPeers");
        if (!string.IsNullOrWhiteSpace(peers))
        {
            var options = ProxyOptions(peers);
            builder.Services.AddSingleton(options);
        }

        var cert = X509CertificateLoader.LoadPkcs12(
            Convert.FromBase64String(Required(config,"DataProtection:CertificateBase64")),
            Required(config,"DataProtection:CertificatePassword"), X509KeyStorageFlags.EphemeralKeySet);
        using var rsa = cert.GetRSAPrivateKey();
        if (rsa is null || rsa.KeySize < 2048 || cert.NotAfter.ToUniversalTime() <= DateTime.UtcNow ||
            cert.NotBefore.ToUniversalTime() > DateTime.UtcNow)
            throw new InvalidOperationException("A valid RSA protection certificate is required.");
        builder.Services.AddDataProtection()
            .SetApplicationName($"PUNDO:{builder.Environment.EnvironmentName}:{origin.Host}")
            .PersistKeysToDbContext<ApplicationDbContext>()
            .ProtectKeysWithCertificate(cert)
            .UnprotectKeysWithAnyCertificate(cert);
    }

    public static Uri MailOrigin(IConfiguration config)
    {
        if (!Uri.TryCreate(Required(config,"Mail:PublicOrigin"),UriKind.Absolute,out var uri)
            || uri.Scheme != Uri.UriSchemeHttps || uri.AbsolutePath != "/" || uri.UserInfo != ""
            || uri.Query != "" || uri.Fragment != "" || string.IsNullOrEmpty(uri.Host))
            throw new InvalidOperationException("Mail:PublicOrigin must be an HTTPS origin without a path.");
        return uri;
    }

    public static ForwardedHeadersOptions ProxyOptions(string peers)
    {
        var options = new ForwardedHeadersOptions
        {
            ForwardedHeaders = ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedFor,
            ForwardedForHeaderName = "X-Real-IP", ForwardLimit = 1, RequireHeaderSymmetry = true
        };
        options.KnownIPNetworks.Clear();
        options.KnownProxies.Clear();
        foreach(var peer in peers.Split(',', StringSplitOptions.TrimEntries))
        {
            if(IPAddress.TryParse(peer, out var address)) options.KnownProxies.Add(address);
            else if(System.Net.IPNetwork.TryParse(peer, out var network) && network.PrefixLength > 0)
                options.KnownIPNetworks.Add(network);
            else throw new InvalidOperationException("Invalid trusted proxy address or network.");
        }
        return options;
    }
}
