import { headers } from 'next/headers'
import { visitorTagFrom } from './visitor-tag'

/** Отпечаток того, кто сейчас открыл страницу. Подробности — в visitor-tag.ts */
export async function visitorTag(): Promise<string> {
  return visitorTagFrom(await headers())
}
