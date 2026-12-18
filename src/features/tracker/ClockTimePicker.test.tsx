import 'fake-indexeddb/auto'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { db } from '@/db'
import { ClockTimePicker, formatDisplayTime12h, to12Hour, to24Hour } from './ClockTimePicker'
import { TrackerView } from './TrackerView'

function ControlledClock({ initial = '09:15' }: { initial?: string }) {
  const [time, setTime] = useState(initial)
  return (
    <div>
      <ClockTimePicker value={time} onChange={setTime} defaultOpen />
      <output data-testid="raw-time">{time}</output>
    </div>
  )
}

describe('ClockTimePicker helpers', () => {
  it('converts between 24h and 12h formats accurately', () => {
    expect(to12Hour(0)).toEqual({ hour12: 12, period: 'AM' })
    expect(to12Hour(12)).toEqual({ hour12: 12, period: 'PM' })
    expect(to12Hour(15)).toEqual({ hour12: 3, period: 'PM' })
    expect(to24Hour(12, 'AM')).toBe(0)
    expect(to24Hour(12, 'PM')).toBe(12)
    expect(to24Hour(8, 'PM')).toBe(20)
    expect(formatDisplayTime12h('20:08')).toBe('08:08 PM')
  })
})

describe('ClockTimePicker component', () => {
  it('selects hour, auto-switches to minutes, updates minutes, toggles AM/PM, and nudges ±1m', () => {
    render(<ControlledClock initial="09:15" />)

    expect(screen.getByTestId('raw-time')).toHaveTextContent('09:15')
    expect(screen.getByLabelText('Hour clock face')).toBeInTheDocument()

    // Select 3 o'clock -> switches to minute face
    fireEvent.click(screen.getByRole('button', { name: "3 o'clock" }))
    expect(screen.getByTestId('raw-time')).toHaveTextContent('03:15')
    expect(screen.getByLabelText('Minute clock face')).toBeInTheDocument()

    // Select 45 minutes
    fireEvent.click(screen.getByRole('button', { name: '45 minutes' }))
    expect(screen.getByTestId('raw-time')).toHaveTextContent('03:45')

    // Switch to PM -> 15:45
    fireEvent.click(screen.getByRole('button', { name: 'PM' }))
    expect(screen.getByTestId('raw-time')).toHaveTextContent('15:45')

    // Nudge +1m and -1m
    fireEvent.click(screen.getByRole('button', { name: 'Add 1 minute' }))
    expect(screen.getByTestId('raw-time')).toHaveTextContent('15:46')
    fireEvent.click(screen.getByRole('button', { name: 'Subtract 1 minute' }))
    expect(screen.getByTestId('raw-time')).toHaveTextContent('15:45')
  })
})

describe('TrackerView daily log buttons', () => {
  beforeEach(async () => {
    await db.open()
    await db.logs.clear()
  })

  afterEach(async () => {
    db.close()
    await indexedDB.deleteDatabase('baby-meal-db')
  })

  it('opens QuickLogSheet with clock view (no scrolling time input) when pressing a daily log button', async () => {
    const { container } = render(
      <MemoryRouter>
        <TrackerView />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Weight' }))

    expect(screen.getByRole('dialog', { name: 'Log Weight' })).toBeInTheDocument()
    expect(screen.getByLabelText(/Weight \(kg\)/i)).toBeInTheDocument()
    expect(container.querySelector('input[type="time"]')).toBeNull()
    expect(container.querySelector('input[type="datetime-local"]')).toBeNull()

    // Open clock view and pick 07:30 AM
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    expect(screen.getByLabelText('Hour clock face')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'AM' }))
    fireEvent.click(screen.getByRole('button', { name: "7 o'clock" }))
    fireEvent.click(screen.getByRole('button', { name: '30 minutes' }))

    // Enter weight and save
    fireEvent.change(screen.getByLabelText(/Weight \(kg\)/i), {
      target: { value: '9.4' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save log' }))

    await waitFor(async () => {
      const saved = await db.logs.toArray()
      expect(saved).toHaveLength(1)
      expect(saved[0].type).toBe('weight')
      expect(saved[0].value).toBe(9.4)
      expect(saved[0].unit).toBe('kg')
      const savedDate = new Date(saved[0].at)
      expect(savedDate.getHours()).toBe(7)
      expect(savedDate.getMinutes()).toBe(30)
    })
  })
})
