import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import StarRating from './Estrellas';

afterEach(cleanup);

const filledStars = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('svg')).filter((svg) => svg.getAttribute('fill') === '#F6B40E').length;

describe('StarRating', () => {
  it('renders five stars by default and fills as many as the rating', () => {
    const { container } = render(<StarRating rating={3} reviews={4} />);
    expect(container.querySelectorAll('svg')).toHaveLength(5);
    expect(filledStars(container)).toBe(3);
  });

  it('respects a custom maximum', () => {
    const { container } = render(<StarRating rating={2} reviews={1} max={10} />);
    expect(container.querySelectorAll('svg')).toHaveLength(10);
    expect(filledStars(container)).toBe(2);
  });

  it('uses the plural form for several reviews', () => {
    render(<StarRating rating={5} reviews={5} />);
    expect(screen.getByText('(5 reseñas)')).toBeTruthy();
  });

  it('uses the singular form for one review', () => {
    render(<StarRating rating={5} reviews={1} />);
    expect(screen.getByText('(1 reseña)')).toBeTruthy();
  });
});
