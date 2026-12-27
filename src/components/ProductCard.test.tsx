// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ProductCard } from './ProductCard';

it('requires opt-in for remote images and falls back if loading fails', () => {
  const item = {
    id: 'P1',
    score: 0.5,
    price_cents: null,
    title: 'Guitar',
    image_url: 'https://example.invalid/g.jpg',
  };
  const { container, rerender } = render(<ProductCard item={item} rank={1} remote={false} />);
  expect(screen.getByText('价格待定')).toBeTruthy();
  expect(container.querySelector('img')).toBeNull();
  rerender(<ProductCard item={item} rank={1} remote />);
  const img = container.querySelector('img')!;
  expect(img.getAttribute('src')).toBe(item.image_url);
  fireEvent.error(img);
  expect(container.querySelector('img')).toBeNull();
});
