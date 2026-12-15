"""Branded HTML e-mail for new messages (used when the Message API sends via SMTP)."""
from datetime import timedelta, timezone
from html import escape

WIB = timezone(timedelta(hours=7))

FONT = "'Plus Jakarta Sans','Segoe UI',Roboto,Helvetica,Arial,sans-serif"


def render(mid, name, email, body, lang, created, deliver_at, site="https://hendrosaragih.github.io/hero/"):
    n, e = escape(name), escape(email)
    msg = escape(body).replace("\n", "<br>")
    row = lambda k, v: (f'<tr><td style="padding:6px 0;color:#71717a;font-size:13px;width:120px">{k}</td>'
                        f'<td style="padding:6px 0;color:#18181b;font-size:13px;font-weight:600">{v}</td></tr>')
    return f"""<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:{FONT}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e4e4e7">
  <tr><td style="background:linear-gradient(135deg,#06b6d4,#6366f1);background-color:#4f46e5;padding:28px 32px">
    <div style="font-size:12px;letter-spacing:3px;color:#e0f2fe;font-weight:700">HERO · LEAVE A MESSAGE</div>
    <div style="margin-top:8px;font-size:22px;line-height:30px;color:#ffffff;font-weight:800">New message from {n}</div>
  </td></tr>
  <tr><td style="padding:28px 32px 8px">
    <div style="border-left:4px solid #06b6d4;background:#f8fafc;border-radius:8px;padding:16px 18px;font-size:15px;line-height:24px;color:#27272a">{msg}</div>
  </td></tr>
  <tr><td style="padding:16px 32px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    {row("From", n)}{row("Email", f'<a href="mailto:{e}" style="color:#4f46e5;text-decoration:none">{e}</a>')}
    {row("Written", f"{created.astimezone(WIB):%d %b %Y, %H:%M} WIB")}{row("Delivered", f"{deliver_at.astimezone(WIB):%d %b %Y, %H:%M} WIB")}
    {row("Language", escape(lang or "-"))}{row("Message ID", f"#{mid}")}
  </table></td></tr>
  <tr><td style="padding:20px 32px 32px">
    <a href="mailto:{e}?subject=Re:%20your%20message%20on%20HERO" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:10px">Reply to {n}</a>
  </td></tr>
  <tr><td style="padding:16px 32px;border-top:1px solid #f4f4f5;font-size:12px;color:#a1a1aa">Sent by the HERO platform · <a href="{site}" style="color:#a1a1aa">{site}</a></td></tr>
</table></td></tr></table></body></html>"""
