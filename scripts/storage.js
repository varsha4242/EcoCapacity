import { statfs } from 'node:fs/promises'
const { bavail, bsize } = await statfs(process.cwd())
console.log((bavail * bsize / 2 ** 30).toFixed(2), 'GiB available')
