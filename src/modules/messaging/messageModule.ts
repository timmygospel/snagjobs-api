import pool from '@infra/database/client';
import { MessageRepository } from './infra/MessageRepository';
import { JobRepository } from '@modules/jobs/infra/JobRepository';
import { JobInterestRepository } from '@modules/jobs/infra/JobInterestRepository';
import { SendMessageUseCase } from './useCases/sendMessage/SendMessageUseCase';
import { GetMessagesUseCase } from './useCases/getMessages/GetMessagesUseCase';

/**
 * Composition root for the messaging module.
 * Shares the same pool as other modules; each module instantiates its own
 * repository wrappers (the pool itself is the singleton).
 */
const messageRepository = new MessageRepository(pool);
const jobRepository = new JobRepository(pool);
const jobInterestRepository = new JobInterestRepository(pool);

export const sendMessageUseCase = new SendMessageUseCase(
  messageRepository,
  jobRepository,
  jobInterestRepository,
);

export const getMessagesUseCase = new GetMessagesUseCase(
  messageRepository,
  jobRepository,
  jobInterestRepository,
);
