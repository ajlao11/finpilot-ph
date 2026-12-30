using System.Net;
using System.Net.Mail;
using Microsoft.AspNetCore.Identity;
using FinPilot.Api.Models;

namespace FinPilot.Api;

public sealed class IdentityMail(IConfiguration config, IWebHostEnvironment env) : IEmailSender<ApplicationUser>
{
    public Task SendConfirmationLinkAsync(ApplicationUser user, string email, string link)
    {
        if (config["Mail:PublicOrigin"] is null && env.IsDevelopment())
            return Task.CompletedTask;
        var trusted = new Uri(config["Mail:PublicOrigin"]!);
        if (trusted.Scheme != "https") throw new InvalidOperationException("HTTPS mail origin required.");
        var url = new Uri(trusted, new Uri(WebUtility.HtmlDecode(link)).PathAndQuery);
        return Send(email, "Confirm your FinPilot PH email", "Open this link to verify your address: " + url.AbsoluteUri);
    }

    public Task SendPasswordResetCodeAsync(ApplicationUser user, string email, string code) =>
        Send(email, "Reset your FinPilot PH password", "Enter this reset code in FinPilot PH: " + WebUtility.HtmlDecode(code));

    public Task SendPasswordResetLinkAsync(ApplicationUser user, string email, string link) =>
        throw new NotSupportedException("Use the Identity reset code flow.");

    private async Task Send(string email, string subject, string body)
    {
        if (env.IsDevelopment() && config["Mail:Host"] is null) return;
        using var smtp = new SmtpClient(config["Mail:Host"]!, config.GetValue("Mail:Port", 587))
        {
            EnableSsl = true,
            Credentials = new NetworkCredential(config["Mail:User"], config["Mail:Password"])
        };
        using var message = new MailMessage(config["Mail:From"]!, email, subject, body);
        await smtp.SendMailAsync(message);
    }
}
