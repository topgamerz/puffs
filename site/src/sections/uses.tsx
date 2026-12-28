import type { ReactElement } from 'react'
import { Talk } from '../parts/talk.tsx'
import { Chores } from '../uses/chores.tsx'
import { DemoIcon } from '../uses/demo-icon.tsx'
import { Meeting } from '../uses/meeting.tsx'
import { Rating } from '../uses/rating.tsx'
import type { Item } from '../uses/shelf.tsx'
import { Shelf } from '../uses/shelf.tsx'
import { SignIn } from '../uses/sign-in.tsx'
import { Tour } from '../uses/tour.tsx'
import { Upload } from '../uses/upload.tsx'

const ITEMS: readonly Item[] = [
  { name: 'Agent chat', icon: <DemoIcon name="chat" />, content: <Talk /> },
  { name: 'Sign in', icon: <DemoIcon name="lock" />, content: <SignIn /> },
  { name: 'Upload', icon: <DemoIcon name="upload" />, content: <Upload /> },
  { name: 'Meeting', icon: <DemoIcon name="call" />, content: <Meeting /> },
  { name: 'Tasks', icon: <DemoIcon name="tasks" />, content: <Chores /> },
  { name: 'Rating', icon: <DemoIcon name="star" />, content: <Rating /> },
  { name: 'Tour', icon: <DemoIcon name="tour" />, content: <Tour /> },
]

export const Uses = (): ReactElement => {
  return (
    <section className="uses" id="uses">
      <div className="examples">
        <div className="opening">
          <h2>Botijos in action</h2>
          <p>
            Try seven live examples for your app. The code is yours to keep.
          </p>
        </div>
        <Shelf items={ITEMS} />
      </div>
    </section>
  )
}
