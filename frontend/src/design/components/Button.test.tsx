import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button } from '@/design/components/Button'

describe('Button', () => {
  it('renders children and handles click', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)

    const button = screen.getByRole('button', { name: 'Save' })
    await userEvent.click(button)

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('is disabled when the disabled prop is set', () => {
    render(<Button disabled>Save</Button>)
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('exposes data-variant and data-size attributes for v3 keycap styling', () => {
    render(
      <>
        <Button variant="primary">Create</Button>
        <Button variant="soft" size="sm">
          Filter
        </Button>
      </>,
    )

    const primary = screen.getByRole('button', { name: 'Create' })
    expect(primary).toHaveAttribute('data-variant', 'primary')
    expect(primary).toHaveAttribute('data-size', 'md')

    const soft = screen.getByRole('button', { name: 'Filter' })
    expect(soft).toHaveAttribute('data-variant', 'soft')
    expect(soft).toHaveAttribute('data-size', 'sm')
  })
})
