'use client';

import { useState } from 'react';
import { Box, Container, Typography } from '@mui/material';

import type { Priority } from '@/types/priority';
import MessagesList from '@/components/MessagesList';
import { useMessages } from '@/hooks/useMessages';
import { APP_CONFIG } from '@/config';

/**
 * Public read-only message feed. Anyone can browse — no sign-in required.
 * No delete, no compose CTA-in-page (the AppBar's Sign-In button is the
 * single conversion path). Filter by priority is the same query-param round-
 * trip the dashboard uses, so the lecture point about "the toggle drives the
 * URL drives the SQL" still lands here.
 */
export default function PublicMessagesPage() {
  const [priority, setPriority] = useState<Priority | null>(null);
  const { messages, loading, error } = useMessages(priority);

  return (
    <Container
      component="main"
      maxWidth="md"
    >
      <Box
        sx={{
          mt: 6,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Typography
          component="h1"
          variant="h5"
          gutterBottom
        >
          Public Messages
        </Typography>

        <MessagesList
          messages={messages}
          loading={loading}
          error={error}
          priority={priority}
          onPriorityChange={setPriority}
          basePath={APP_CONFIG.routes.messagesPublic}
        />
      </Box>
    </Container>
  );
}
