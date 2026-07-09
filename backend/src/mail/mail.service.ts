import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || '',
      },
    });
  }

  async sendVerificationCode(
    email: string,
    nombre: string,
    codigo: string,
  ): Promise<void> {
    const from = process.env.SMTP_FROM || '"SGM" <noreply@sgm.com>';

    const htmlContent = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background-color: #f5f5f4; border-radius: 12px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #064e3b; font-size: 24px; margin: 0;">SGM</h1>
          <p style="color: #78716c; font-size: 14px; margin-top: 4px;">Sistema de Gestión de Mantenimiento</p>
        </div>
        <div style="background: white; border-radius: 8px; padding: 24px; border: 1px solid #e7e5e4;">
          <h2 style="color: #1c1917; font-size: 18px; margin: 0 0 8px 0;">Hola, ${nombre} 👋</h2>
          <p style="color: #57534e; font-size: 14px; line-height: 1.5;">
            Gracias por registrarte en SGM. Para completar tu registro, ingresa el siguiente código de verificación:
          </p>
          <div style="text-align: center; margin: 24px 0;">
            <span style="display: inline-block; background: #064e3b; color: white; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 16px 32px; border-radius: 8px; font-family: 'Courier New', monospace;">
              ${codigo}
            </span>
          </div>
          <p style="color: #78716c; font-size: 13px; text-align: center; margin: 0;">
            Este código expira en <strong>15 minutos</strong>.
          </p>
        </div>
        <p style="color: #a8a29e; font-size: 12px; text-align: center; margin-top: 16px;">
          Si no solicitaste este registro, puedes ignorar este correo.
        </p>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from,
        to: email,
        subject: 'SGM — Código de verificación',
        html: htmlContent,
      });
      this.logger.log(`Código de verificación enviado a ${email}`);
    } catch (error) {
      this.logger.error(
        `Error al enviar correo de verificación a ${email}`,
        error,
      );
      throw error;
    }
  }

  async sendPasswordResetCode(
    email: string,
    nombre: string,
    codigo: string,
  ): Promise<void> {
    const from = process.env.SMTP_FROM || '"SGM" <noreply@sgm.com>';

    const htmlContent = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background-color: #f5f5f4; border-radius: 12px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #064e3b; font-size: 24px; margin: 0;">SGM</h1>
          <p style="color: #78716c; font-size: 14px; margin-top: 4px;">Sistema de Gestión de Mantenimiento</p>
        </div>
        <div style="background: white; border-radius: 8px; padding: 24px; border: 1px solid #e7e5e4;">
          <h2 style="color: #1c1917; font-size: 18px; margin: 0 0 8px 0;">Hola, ${nombre} 👋</h2>
          <p style="color: #57534e; font-size: 14px; line-height: 1.5;">
            Has solicitado restablecer tu contraseña en SGM. Para continuar, ingresa el siguiente código de recuperación:
          </p>
          <div style="text-align: center; margin: 24px 0;">
            <span style="display: inline-block; background: #064e3b; color: white; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 16px 32px; border-radius: 8px; font-family: 'Courier New', monospace;">
              ${codigo}
            </span>
          </div>
          <p style="color: #78716c; font-size: 13px; text-align: center; margin: 0;">
            Este código expira en <strong>15 minutos</strong>.
          </p>
        </div>
        <p style="color: #a8a29e; font-size: 12px; text-align: center; margin-top: 16px;">
          Si no solicitaste este cambio, puedes ignorar de forma segura este correo.
        </p>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from,
        to: email,
        subject: 'SGM — Recuperación de contraseña',
        html: htmlContent,
      });
      this.logger.log(`Código de recuperación enviado a ${email}`);
    } catch (error) {
      this.logger.error(
        `Error al enviar correo de recuperación a ${email}`,
        error,
      );
      throw error;
    }
  }
}
