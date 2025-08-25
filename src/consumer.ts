import amqp from "amqplib";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

export const startSendOtpConsumer = async () => {
  try {
    let connection;
    
    if (process.env.RABBITMQ_URL) {
      // Cloud deployment - use connection URL
      connection = await amqp.connect(process.env.RABBITMQ_URL);
    } else {
      // Local development - use individual parameters
      connection = await amqp.connect({
        protocol: "amqp",
        hostname: process.env.Rabbitmq_Host || "localhost",
        port: 5672,
        username: process.env.Rabbitmq_Username || "guest",
        password: process.env.Rabbitmq_Password || "guest",
      });
    }

    const channel = await connection.createChannel();

    const queueName = "send-otp";

    await channel.assertQueue(queueName, { durable: true });

    console.log("✅ Mail Service consumer started, listening for otp emails");

    channel.consume(queueName, async (msg) => {
      if (msg) {
        try {
          const { to, subject, body } = JSON.parse(msg.content.toString());

          const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || "smtp.gmail.com",
            port: parseInt(process.env.SMTP_PORT || "465"),
            secure: true,
            auth: {
              user: process.env.SMTP_USER || process.env.USER,
              pass: process.env.SMTP_PASS || process.env.PASSWORD,
            },
          });

          await transporter.sendMail({
            from: "Chat app",
            to,
            subject,
            text: body,
          });

          console.log(`OTP mail sent to ${to}`);
          channel.ack(msg);
        } catch (error) {
          console.log("Failed to send otp", error);
        }
      }
    });
  } catch (error) {
    console.log("Failed to start rabbitmq consumer", error);
  }
};
