import { handleImageUpload } from '@/lib/image-upload.server'
import { NOT_READY } from '@/lib/travel.server'

export const POST = (req: Request) => handleImageUpload(req, { bucket: 'place-photos', folder: 'travel', missingBucketMessage: NOT_READY })
