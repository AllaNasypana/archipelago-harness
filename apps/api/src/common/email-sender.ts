// Contract (US-00-02-api): the email port; the SMTP adapter lives in infrastructure/email.

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export abstract class EmailSender {
  abstract send(message: EmailMessage): Promise<void>;
}
