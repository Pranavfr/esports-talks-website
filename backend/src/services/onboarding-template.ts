export function slugifyContributorHandle(displayName: string): string {
  return (
    displayName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'contributor'
  )
}

export function buildContributorPublicUrl(displayName: string): string {
  const handle = slugifyContributorHandle(displayName)
  return `https://esportstalks.com/contributors/${encodeURIComponent(handle)}`
}

export const MCP_CHATGPT_GUIDE_URL =
  'https://drive.google.com/file/d/1CKCX0JUI4yPZqXQgedN1OaWWSLhj_QI8/view?usp=sharing'

export function buildContributorWelcomeMessage(params: {
  name: string
  username: string
  cmsEmail: string
  roleLabel: string
  setupUrl: string
}): {
  publicProfileUrl: string
  emailSubject: string
  welcomeMessage: string
} {
  const firstName = params.name.trim().split(/\s+/)[0] || params.username
  const publicProfileUrl = buildContributorPublicUrl(params.username)
  const emailSubject = 'Welcome to EsportsTalks! Set up your Contributor Account'
  const welcomeMessage = [
    `Hey ${firstName}! Welcome to the EsportsTalks family! Your contributor account is ready.`,
    '',
    '1. First, click this one-time setup link (valid for 7 days) to create your own password and finish your profile:',
    params.setupUrl,
    '',
    '2. For all future logins, save these details:',
    '- Admin Dashboard: https://admin.esportstalks.com',
    `- Login ID: ${params.cmsEmail}`,
    `- Role: ${params.roleLabel}`,
    '',
    '3. Once your profile is ready, you can view your public contributor page here:',
    publicProfileUrl,
    '',
    'Please keep your new password safe and do not share this setup link with anyone.',
    '',
    "We'll be using EsportsTalks MCP for our daily contribution work. It will help you automate several tasks, make your workflow smoother, and save you a lot of time when managing esports data.",
    '',
    "I'll personally guide you through the MCP setup. If you're using ChatGPT, follow this quick setup video:",
    MCP_CHATGPT_GUIDE_URL,
    '',
    'All your submissions will go through our editorial review process before being published.',
    '',
    "Just reply to this message once you receive it, and I'll help you get started with your MCP setup.",
    '',
    'Looking forward to working with you!',
    '',
    'Welcome to the EsportsTalks family!',
  ].join('\n')

  return { publicProfileUrl, emailSubject, welcomeMessage }
}
