using System.Net;
using System.Net.Mail;
using Microsoft.AspNetCore.Identity;
using FinPilot.Api.Models;

namespace FinPilot.Api;

public sealed class IdentityMail(IConfiguration config, IWebHostEnvironment env, IHttpClientFactory clients) : IEmailSender<ApplicationUser>
{
    public Task SendConfirmationLinkAsync(ApplicationUser user, string email, string link)
    {
        if (config["Mail:PublicOrigin"] is null && env.IsDevelopment())
            return Task.CompletedTask;
        var trusted = Hosting.MailOrigin(config);

        var original = new Uri(WebUtility.HtmlDecode(link));
        if (original.AbsolutePath != "/api/auth/confirmEmail")
            throw new InvalidOperationException("Unexpected verification path.");
        var url = new Uri(trusted, "/api/auth/confirmEmail" + original.Query);
        return Send(email, "Confirm your PUNDO email", "Open this link to verify your address: " + url.AbsoluteUri);
    }

    public Task SendPasswordResetCodeAsync(ApplicationUser user, string email, string code) =>
        Send(email, "Reset your PUNDO password", "Enter this reset code in PUNDO: " + WebUtility.HtmlDecode(code));

    public Task SendPasswordResetLinkAsync(ApplicationUser user, string email, string link) =>
        throw new NotSupportedException("Use the Identity reset code flow.");

    private async Task Send(string email, string subject, string body)
    {
        if (config["Mail:ResendApiKey"] is { Length: > 0 } key)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails");
            request.Headers.Authorization = new("Bearer", key);
            request.Content = JsonContent.Create(new { from = config["Mail:From"], to = new[] { email }, subject, text = body });
            using var response = await clients.CreateClient("Mail").SendAsync(request);
            if (!response.IsSuccessStatusCode)
                throw new InvalidOperationException("Verification email service rejected the request.");
            return;
        }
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
