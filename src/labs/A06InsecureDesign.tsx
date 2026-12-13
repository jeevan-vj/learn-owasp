import { useState } from 'react'
import { sleep } from '../lib/sleep'
import type { LabProps } from './types'

const TOTAL_SEATS = 600
const GROUP_LIMIT = 15
const GOAL = 60
const RATE_LIMIT = 3

export default function A06InsecureDesign({ defended, report, log }: LabProps) {
  const [held, setHeld] = useState(0)
  const [requests, setRequests] = useState(0)
  const [repeat, setRepeat] = useState(10)
  const [seats, setSeats] = useState(4)
  const [running, setRunning] = useState(false)

  async function book(count: number, times: number) {
    setRunning(true)
    let currentHeld = held
    let currentRequests = requests
    let blocked = false
    for (let i = 0; i < times; i++) {
      currentRequests++
      log({ kind: 'request', text: `POST /bookings {"showing":"tonight-19:30","seats":${count}}` })
      if (count > GROUP_LIMIT) {
        log({ kind: 'response', text: '402 Deposit required for more than 15 seats' })
        continue
      }
      if (defended && currentRequests > RATE_LIMIT) {
        log({ kind: 'success', text: '429 Too many booking requests, try later' })
        blocked = true
        break
      }
      if (defended && currentHeld + count > GROUP_LIMIT) {
        log({ kind: 'success', text: `402 Deposit required: you already hold ${currentHeld} seats` })
        blocked = true
        continue
      }
      if (currentHeld + count > TOTAL_SEATS) {
        log({ kind: 'response', text: '409 Sold out' })
        break
      }
      currentHeld += count
      setHeld(currentHeld)
      setRequests(currentRequests)
      log({ kind: currentHeld > GROUP_LIMIT ? 'danger' : 'response', text: `201 Held ${count} seats, no deposit (total ${currentHeld})` })
      await sleep(times > 1 ? 60 : 0)
    }
    setRequests(currentRequests)
    setRunning(false)
    if (!defended && currentHeld > GOAL) report('exploited')
    if (defended && blocked && times > 1) report('blocked')
  }

  return (
    <div className="lab-grid">
      <div className="lab-col">
        <div className="cinema-screen">SCREEN · Tonight 19:30</div>
        <div className="seat-map" aria-label={`${held} of ${TOTAL_SEATS} seats held by you`}>
          {Array.from({ length: TOTAL_SEATS }, (_, index) => (
            <i key={index} className={index < held ? 'is-held' : undefined} />
          ))}
        </div>
        <p className="small">
          <b>{held}</b> seats held by you without a deposit · {TOTAL_SEATS - held} left for everyone else
        </p>
      </div>

      <div className="lab-side">
        <h4 className="side-title">Group booking form</h4>
        <div className="row-form">
          <label>
            Seats
            <input type="number" min={1} max={GROUP_LIMIT} value={seats} onChange={(event) => setSeats(Number(event.target.value))} />
          </label>
          <button className="btn" disabled={running} onClick={() => book(seats, 1)}>
            Book
          </button>
        </div>
        <p className="muted small">The form caps seats at 15. The deposit rule lives in the same check.</p>

        <h4 className="side-title">Attacker script</h4>
        <label className="slider">
          Repeat the 15-seat request <b>{repeat}×</b>
          <input type="range" min={2} max={40} value={repeat} onChange={(event) => setRepeat(Number(event.target.value))} />
        </label>
        <button className="btn btn-danger" disabled={running} onClick={() => book(GROUP_LIMIT, repeat)}>
          {running ? 'Running…' : `Send ${repeat} requests`}
        </button>
        <p className="muted small">Goal: hold more than {GOAL} seats.</p>
      </div>
    </div>
  )
}
