import { screen, user } from '@tests/support/domEnvironment';

export function projectItem(name: string) {
  if (!screen.queryByRole('menu', { name: 'Projects' }))
    user.click(screen.getByRole('button', { name: 'Projects' }));
  return screen.getByRole('menuitem', { name });
}
