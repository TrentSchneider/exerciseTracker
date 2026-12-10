import { screen, waitFor, within } from '@testing-library/react';
import { renderApp } from '../../test/ui';
import { BACKUP_STATUS_KEY, getAll, getSetting, initDb, put } from '../../db/db';
import { dateKey } from '../../domain/units';
import { session } from '../../test/helpers';

describe('home dashboard', () => {
  it('saves, edits and deletes an optional check-in without changing recovery', async () => {
    const user = await renderApp('/');
    const card = screen.getByRole('heading', { name: 'Daily check-in (optional)' }).parentElement!;
    const readiness = within(card).getByLabelText('Readiness to train');
    const soreness = within(card).getByLabelText('Overall soreness');
    expect(within(card).getByText(/not medical advice/)).toBeInTheDocument();
    await user.click(within(card).getByRole('button', { name: "Save today's check-in" }));
    expect(within(card).getByRole('alert')).toHaveTextContent('Choose readiness');
    await user.selectOptions(readiness, '2');
    await user.click(within(card).getByRole('button', { name: "Save today's check-in" }));
    await waitFor(async () => expect(await getAll('checkIns')).toEqual([{ id: dateKey(new Date()), readiness: 2 }]));
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Consider a backup' })).toBeInTheDocument();
    await user.selectOptions(readiness, '');
    await user.selectOptions(soreness, '4');
    await user.click(within(card).getByRole('button', { name: "Save today's check-in" }));
    await waitFor(async () => expect(await getAll('checkIns')).toEqual([{ id: dateKey(new Date()), soreness: 4 }]));
    await user.click(within(card).getByRole('button', { name: "Delete today's check-in" }));
    await waitFor(async () => expect(await getAll('checkIns')).toEqual([]));
    await waitFor(() => expect(soreness).toHaveValue(''));
  });

  it('only adjusts quick and suggested workouts when opted in', async () => {
    await initDb();
    await put('checkIns', { id: dateKey(new Date()), readiness: 1 });
    const user = await renderApp('/');
    await user.click(screen.getByRole('button', { name: 'Quick suggested workout' }));
    expect(screen.queryByText(/check-in capped/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Home' }));
    await user.click(screen.getByRole('checkbox', { name: /Use today's check-in/ }));
    await waitFor(async () => expect(await getSetting('settings', {})).toMatchObject({ useCheckInsForSuggestions: true }));
    await user.click(screen.getByRole('button', { name: 'Quick suggested workout' }));
    expect(screen.getByText(/check-in capped/)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Home' }));
    await user.click(screen.getByRole('link', { name: 'Suggest a workout…' }));
    expect(screen.getByText(/check-in influence is on/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Suggest workout' }));
    expect(screen.getByText(/check-in capped/)).toBeInTheDocument();
  });
  it('shows dashboard cards and a welcome card that can be dismissed, persisted, and restored', async () => {
    const user = await renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: "Today's workouts" })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Start a workout' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Recovery' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Build a custom workout' })).toHaveAttribute('href', '#/build');
    expect(screen.getByText('A workout tracker that adapts to you')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Getting Started' }));
    const dialog = screen.getByRole('dialog', { name: 'Getting Started' });
    expect(within(dialog).getByRole('heading', { name: 'How it works' })).toBeInTheDocument();
    expect(within(dialog).getByText(/Your workouts stay on this device/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));

    await user.click(screen.getByRole('button', { name: 'Close welcome card' }));
    await waitFor(() => expect(screen.queryByText('A workout tracker that adapts to you')).not.toBeInTheDocument());
    await waitFor(async () => expect((await getSetting<any>('settings', {})).welcomeDismissed).toBe(true));

    await user.click(screen.getByRole('link', { name: 'Settings' }));
    await user.click(await screen.findByRole('checkbox', { name: /Show the welcome card/ }));
    await user.click(screen.getByRole('link', { name: 'Home' }));
    expect(await screen.findByText('A workout tracker that adapts to you')).toBeInTheDocument();
  });

  it('keeps the recovery map on its own page', async () => {
    const user = await renderApp('/');
    await user.click(await screen.findByRole('link', { name: 'Recovery' }));
    expect(await screen.findByRole('heading', { name: 'Muscle recovery' })).toBeInTheDocument();
  });

  it('snoozes the backup reminder across navigation and links to backup settings', async () => {
    await initDb();
    await put('sessions', session('bench_press', [{}]));
    const user = await renderApp('/');
    expect(screen.getByRole('heading', { name: 'Consider a backup' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Backup settings' })).toHaveAttribute('href', '#/settings');
    await user.click(screen.getByRole('button', { name: 'Remind me in 7 days' }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Consider a backup' })).not.toBeInTheDocument());
    expect(await getSetting<{ reminderDismissedAt: number }>(BACKUP_STATUS_KEY, { reminderDismissedAt: 0 })).toMatchObject({
      reminderDismissedAt: expect.any(Number),
    });
    await user.click(screen.getByRole('link', { name: 'Settings' }));
    await user.click(screen.getByRole('link', { name: 'Home' }));
    expect(screen.queryByRole('heading', { name: 'Consider a backup' })).not.toBeInTheDocument();
  });

  it('configures optional goals and shows completed activity separately from scheduled workouts', async () => {
    await initDb();
    const now = Date.now();
    await put('sessions', session('bench_press', [{}, {}], { at: now, id: 'done' }));
    await put('plans', { id: 'planned', date: dateKey(new Date()), workoutId: 'missing' });
    const user = await renderApp('/');
    expect(screen.getByText('No weekly goals set.')).toBeInTheDocument();
    expect(screen.getByText('Planned')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Configure weekly goals' }));
    const workouts = screen.getByRole('textbox', { name: 'Completed workouts per week' });
    const sets = screen.getByRole('textbox', { name: 'Logged sets per week' });
    await user.type(workouts, '0');
    await user.click(screen.getByRole('button', { name: 'Save weekly goals' }));
    expect(screen.getByRole('alert')).toHaveTextContent('positive whole numbers');
    await user.clear(workouts);
    await user.type(workouts, '1');
    await user.type(sets, '3');
    await user.click(screen.getByRole('button', { name: 'Save weekly goals' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Weekly goals saved');
    expect(await getSetting('settings', {})).toMatchObject({ weeklyWorkoutGoal: 1, weeklySetGoal: 3 });
    await user.click(screen.getByRole('link', { name: 'Home' }));
    expect(screen.getByText(/Completed workouts:/)).toHaveTextContent('1 / 1 · Goal reached');
    expect(screen.getByText(/Logged sets:/)).toHaveTextContent('2 / 3');
    expect(screen.getByRole('progressbar', { name: 'Logged sets goal' })).toHaveAttribute('value', '2');
    expect(screen.getByText(/Current week to date/)).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Configure weekly goals' }));
    expect(screen.getByRole('textbox', { name: 'Completed workouts per week' })).toHaveValue('1');
    await user.clear(screen.getByRole('textbox', { name: 'Completed workouts per week' }));
    await user.clear(screen.getByRole('textbox', { name: 'Logged sets per week' }));
    await user.click(screen.getByRole('button', { name: 'Save weekly goals' }));
    await screen.findByRole('status');
    await user.click(screen.getByRole('link', { name: 'Home' }));
    expect(screen.getByText('No weekly goals set.')).toBeInTheDocument();
  });
});
