import * as admin from 'firebase-admin'
import type { NotificationType, Prisma } from '@prisma/client'
import { prisma } from './prisma'

export type NotificationDeliveryResult = {
  success: boolean
  tokens: number
  successCount: number
  failureCount: number
  skipped?: 'no_tokens' | 'firebase_unavailable'
  notificationId?: string
}

type NotificationData = Record<string, unknown>

type NotificationOptions = {
  type?: NotificationType
  url?: string
  data?: NotificationData
  persist?: boolean
}

type StoredNotificationPayload = {
  type?: NotificationType
  title: string
  body: string
  url?: string
  data?: NotificationData
}

function logDeliveryResult(
  scope: string,
  meta: Record<string, unknown>,
  result: NotificationDeliveryResult
) {
  if (result.skipped) {
    console.warn(`[${scope}] Push skipped`, {
      ...meta,
      skipped: result.skipped,
      tokens: result.tokens,
      successCount: result.successCount,
      failureCount: result.failureCount,
    })
    return
  }

  if (!result.success || result.failureCount > 0) {
    console.warn(`[${scope}] Push delivery issue`, {
      ...meta,
      tokens: result.tokens,
      successCount: result.successCount,
      failureCount: result.failureCount,
    })
  }
}

function normalizeNotificationData(data?: NotificationData) {
  if (!data) return undefined

  const entries = Object.entries(data)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => [
      key,
      typeof value === 'string' ? value : JSON.stringify(value),
    ])

  if (entries.length === 0) return undefined
  return Object.fromEntries(entries) as Record<string, string>
}

function buildPushPayload(
  data: NotificationData | undefined,
  meta: { url?: string; type: NotificationType; notificationId?: string }
) {
  return {
    ...(data ?? {}),
    ...(meta.url ? { url: meta.url } : {}),
    type: meta.type,
    ...(meta.notificationId ? { notificationId: meta.notificationId } : {}),
  }
}

function getNotificationBaseUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL
  if (process.env.NEXTAUTH_URL) return process.env.NEXTAUTH_URL
  if (process.env.AUTH_URL) return process.env.AUTH_URL
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return 'http://localhost:3000'
}

function toAbsoluteNotificationUrl(url?: string) {
  if (!url) return undefined

  try {
    return new URL(url).toString()
  } catch {
    return new URL(url, getNotificationBaseUrl()).toString()
  }
}

function buildMulticastMessage(
  tokens: string[],
  title: string,
  body: string,
  data?: NotificationData
): admin.messaging.MulticastMessage {
  const normalizedData = normalizeNotificationData(data)
  const link = toAbsoluteNotificationUrl(normalizedData?.url)
  const tag = normalizedData?.notificationId || normalizedData?.type || 'le-cadran'

  return {
    tokens,
    notification: { title, body },
    data: normalizedData,
    webpush: {
      fcmOptions: link
        ? {
            link,
          }
        : undefined,
      notification: {
        icon: '/favicon-192.png',
        badge: '/favicon-192.png',
        vibrate: [160, 80, 160],
        requireInteraction: true,
        renotify: true,
        silent: false,
        tag,
      },
    },
  }
}

function decodeFirebasePrivateKey(value?: string | null) {
  return value?.replace(/\\n/g, '\n') || undefined
}

function parseFirebaseServiceAccountJson(rawValue?: string | null) {
  if (!rawValue) return null

  try {
    return JSON.parse(rawValue) as {
      project_id?: string
      projectId?: string
      client_email?: string
      clientEmail?: string
      private_key?: string
      privateKey?: string
    }
  } catch (error) {
    console.error('[FCM-ADMIN] Invalid FIREBASE service account JSON:', error)
    return null
  }
}

function resolveFirebaseAdminCredential() {
  const inlineServiceAccount = parseFirebaseServiceAccountJson(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
  const base64ServiceAccount = parseFirebaseServiceAccountJson(
    process.env.FIREBASE_SERVICE_ACCOUNT_BASE64
      ? Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, 'base64').toString('utf8')
      : undefined
  )
  const serviceAccount = inlineServiceAccount ?? base64ServiceAccount

  return {
    projectId:
      process.env.FIREBASE_PROJECT_ID ??
      serviceAccount?.projectId ??
      serviceAccount?.project_id ??
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    clientEmail:
      process.env.FIREBASE_CLIENT_EMAIL ??
      serviceAccount?.clientEmail ??
      serviceAccount?.client_email,
    privateKey: decodeFirebasePrivateKey(
      process.env.FIREBASE_PRIVATE_KEY ??
        serviceAccount?.privateKey ??
        serviceAccount?.private_key
    ),
  }
}

if (!admin.apps.length) {
  try {
    const firebaseAdminCredential = resolveFirebaseAdminCredential()

    if (
      !firebaseAdminCredential.projectId ||
      !firebaseAdminCredential.clientEmail ||
      !firebaseAdminCredential.privateKey
    ) {
      console.warn('[FCM-ADMIN] Firebase admin env is incomplete.', {
        hasProjectId: Boolean(firebaseAdminCredential.projectId),
        hasClientEmail: Boolean(firebaseAdminCredential.clientEmail),
        hasPrivateKey: Boolean(firebaseAdminCredential.privateKey),
      })
    } else {
      admin.initializeApp({
        credential: admin.credential.cert(firebaseAdminCredential),
      })
    }
  } catch (error) {
    console.error('[FCM-ADMIN] Firebase admin initialization error:', error)
  }
}

async function createStoredNotification(userId: string, payload: StoredNotificationPayload) {
  return prisma.notification.create({
    data: {
      userId,
      type: payload.type ?? 'SYSTEM',
      title: payload.title,
      body: payload.body,
      url: payload.url ?? null,
      data: payload.data ? (payload.data as Prisma.InputJsonValue) : undefined,
    },
    select: { id: true },
  })
}

async function sendMulticastToTokens(
  tokens: string[],
  title: string,
  body: string,
  data?: NotificationData
): Promise<NotificationDeliveryResult> {
  if (!admin.apps.length) {
    console.error('[FCM-ADMIN] Firebase admin is not initialized. Push notification skipped.')
    return {
      success: false,
      tokens: tokens.length,
      successCount: 0,
      failureCount: 0,
      skipped: 'firebase_unavailable',
    }
  }

  if (tokens.length === 0) {
    return {
      success: false,
      tokens: 0,
      successCount: 0,
      failureCount: 0,
      skipped: 'no_tokens',
    }
  }

  const message = buildMulticastMessage(tokens, title, body, data)
  const response = await admin.messaging().sendEachForMulticast(message)

  if (response.failureCount > 0) {
    const failedResponses = response.responses
      .map((result, index) => (!result.success ? {
        token: tokens[index],
        code: result.error?.code ?? 'unknown',
        message: result.error?.message ?? 'Unknown Firebase error',
      } : null))
      .filter((result): result is { token: string; code: string; message: string } => Boolean(result))

    if (failedResponses.length > 0) {
      console.warn('[FCM-ADMIN] Token delivery failures', failedResponses)
    }

    const failedTokens = response.responses
      .map((result, index) => (!result.success ? tokens[index] : null))
      .filter((token): token is string => Boolean(token))

    if (failedTokens.length > 0) {
      await prisma.pushToken.deleteMany({
        where: { token: { in: failedTokens } },
      })
    }
  }

  return {
    success: response.successCount > 0,
    tokens: tokens.length,
    successCount: response.successCount,
    failureCount: response.failureCount,
  }
}

async function sendPushToUser(
  userId: string,
  title: string,
  body: string,
  data?: NotificationData
) {
  const tokens = await prisma.pushToken.findMany({
    where: { userId },
    select: { token: true },
  })

  return sendMulticastToTokens(
    tokens.map(({ token }) => token),
    title,
    body,
    data
  )
}

async function sendPushToVisitor(
  visitorToken: string,
  title: string,
  body: string,
  data?: NotificationData
) {
  const tokens = await prisma.pushToken.findMany({
    where: { visitorToken },
    select: { token: true },
  })

  return sendMulticastToTokens(
    tokens.map(({ token }) => token),
    title,
    body,
    data
  )
}

export async function createNotificationForUser(
  userId: string,
  payload: StoredNotificationPayload
) {
  return createStoredNotification(userId, payload)
}

export async function sendPushNotificationToUser(
  userId: string,
  title: string,
  body: string,
  data?: NotificationData,
  options?: Omit<NotificationOptions, 'persist'>
) {
  try {
    const result = await sendPushToUser(
      userId,
      title,
      body,
      buildPushPayload(data, {
        url: options?.url,
        type: options?.type ?? 'SYSTEM',
      })
    )

    logDeliveryResult('PUSH_NOTIFICATION_TO_USER', {
      userId,
      type: options?.type ?? 'SYSTEM',
      title,
    }, result)

    return result
  } catch (error) {
    console.error('Error sending push notification to user:', error)
    return {
      success: false,
      tokens: 0,
      successCount: 0,
      failureCount: 0,
    }
  }
}

export async function sendNotificationToUser(
  userId: string,
  title: string,
  body: string,
  data?: NotificationData,
  options?: NotificationOptions
) {
  const type = options?.type ?? 'SYSTEM'
  let notificationId: string | undefined

  try {
    if (options?.persist !== false) {
      const notification = await createStoredNotification(userId, {
        type,
        title,
        body,
        url: options?.url,
        data,
      })
      notificationId = notification.id
    }

    const result = await sendPushToUser(
      userId,
      title,
      body,
      buildPushPayload(data, {
        url: options?.url,
        type,
        notificationId,
      })
    )

    logDeliveryResult('NOTIFICATION_TO_USER', {
      userId,
      type,
      title,
      notificationId,
    }, result)

    return {
      ...result,
      notificationId,
    }
  } catch (error) {
    console.error('Error sending notification to user:', error)
    return {
      success: false,
      tokens: 0,
      successCount: 0,
      failureCount: 0,
      notificationId,
    }
  }
}

export async function sendNotificationToVisitor(
  visitorToken: string,
  title: string,
  body: string,
  data?: NotificationData,
  options?: Omit<NotificationOptions, 'persist'>
) {
  try {
    const result = await sendPushToVisitor(
      visitorToken,
      title,
      body,
      buildPushPayload(data, {
        url: options?.url,
        type: options?.type ?? 'SYSTEM',
      })
    )

    logDeliveryResult('NOTIFICATION_TO_VISITOR', {
      visitorToken,
      type: options?.type ?? 'SYSTEM',
      title,
    }, result)

    return result
  } catch (error) {
    console.error('Error sending notification to visitor:', error)
    return {
      success: false,
      tokens: 0,
      successCount: 0,
      failureCount: 0,
    }
  }
}

export async function sendNotificationToAdmins(
  title: string,
  body: string,
  data?: NotificationData,
  options?: NotificationOptions
) {
  try {
    const admins = await prisma.user.findMany({
      where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } },
      select: { id: true },
    })

    let tokens = 0
    let successCount = 0
    let failureCount = 0

    for (const adminUser of admins) {
      const result = await sendNotificationToUser(
        adminUser.id,
        title,
        body,
        data,
        options
      )
      tokens += result.tokens
      successCount += result.successCount
      failureCount += result.failureCount
    }

    return {
      success: successCount > 0 || admins.length > 0,
      tokens,
      successCount,
      failureCount,
    }
  } catch (error) {
    console.error('Error sending notification to admins:', error)
    return {
      success: false,
      tokens: 0,
      successCount: 0,
      failureCount: 0,
    }
  }
}
