import { NextResponse } from 'next/server'
import { submitContributorApplication } from '@esportstalks/backend'
import { ZodError } from 'zod'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const application = await submitContributorApplication(body)
    return NextResponse.json(
      { ok: true, id: application.id, application },
      { status: 201 }
    )
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? 'Please check all required fields.' },
        { status: 400 }
      )
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Could not submit your pitch right now.',
      },
      { status: 400 }
    )
  }
}
