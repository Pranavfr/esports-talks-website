import { Hono } from 'hono'
import app from './dist/vercel-bundle.mjs'

const entry = app instanceof Hono ? app : new Hono().route('/', app)

export default entry
