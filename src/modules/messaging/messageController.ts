import { Request, Response } from 'express';
import { handleError } from '@common/errors/handleError';
import { sendMessageUseCase, getMessagesUseCase } from './messageModule';

/**
 * POST /jobs/:id/messages
 * Sends a message on a job.
 * Accessible to the job's customer and any trader with a non-rejected interest record.
 * Returns 201 with the created message.
 */
export async function sendMessage(req: Request, res: Response): Promise<void> {
  try {
    const message = await sendMessageUseCase.execute({
      jobId: req.params.id,
      senderId: req.user!.id,
      body: req.body.body,
    });

    res.status(201).json({
      id: message.id,
      jobId: message.jobId,
      senderId: message.senderId,
      body: message.body,
      createdAt: message.createdAt,
    });
  } catch (err) {
    handleError(res, err);
  }
}

/**
 * GET /jobs/:id/messages
 * Returns all messages for a job in chronological order (oldest first).
 * Accessible to the job's customer and any trader with a non-rejected interest record.
 */
export async function getMessages(req: Request, res: Response): Promise<void> {
  try {
    const messages = await getMessagesUseCase.execute(req.params.id, req.user!.id);

    res.status(200).json(
      messages.map((m) => ({
        id: m.id,
        jobId: m.jobId,
        senderId: m.senderId,
        body: m.body,
        createdAt: m.createdAt,
      })),
    );
  } catch (err) {
    handleError(res, err);
  }
}
