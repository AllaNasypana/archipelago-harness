'use client';

import * as Menu from '@radix-ui/react-dropdown-menu';
import { Check } from 'lucide-react';
import { createContext, use, type ComponentProps, type ReactNode, type Ref } from 'react';
import { useDropdownMenu } from './use-dropdown-menu';
import { cn } from '@/lib/utils/cn';
import { popoverItem, popoverSurface } from '@/components/ui/popover-surface';

type MenuState = ReturnType<typeof useDropdownMenu>;

const MenuContext = createContext<MenuState | null>(null);

function useMenuState(): MenuState {
  const state = use(MenuContext);
  if (!state) throw new Error('A dropdown menu part is used outside DropdownMenu');
  return state;
}

/** A modal menu button: arrow keys, typeahead and Escape from Radix; focus rules from `useDropdownMenu`. */
export function DropdownMenu({ children }: { children: ReactNode }) {
  const state = useDropdownMenu();

  return (
    <MenuContext value={state}>
      <Menu.Root open={state.open} onOpenChange={state.onOpenChange}>
        {children}
      </Menu.Root>
    </MenuContext>
  );
}

export function DropdownMenuTrigger(props: ComponentProps<typeof Menu.Trigger>) {
  const { triggerRef } = useMenuState();

  return <Menu.Trigger ref={triggerRef as Ref<HTMLButtonElement>} {...props} />;
}

export function DropdownMenuContent({
  className,
  onKeyDown,
  ...props
}: ComponentProps<typeof Menu.Content>) {
  const { handleOpenAutoFocus, handleKeyDown, handleCloseAutoFocus } = useMenuState();

  // Radix passes this through to its Menu but leaves it out of the dropdown's props type.
  const openFocus = { onOpenAutoFocus: handleOpenAutoFocus };

  return (
    <Menu.Portal>
      <Menu.Content
        align="end"
        sideOffset={8}
        loop={false}
        {...openFocus}
        onCloseAutoFocus={handleCloseAutoFocus}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          handleKeyDown(event);
        }}
        className={cn(popoverSurface, 'min-w-56', className)}
        {...props}
      />
    </Menu.Portal>
  );
}

export function DropdownMenuLabel({ className, ...props }: ComponentProps<typeof Menu.Label>) {
  return <Menu.Label className={cn('px-2 py-2', className)} {...props} />;
}

export function DropdownMenuSeparator({
  className,
  ...props
}: ComponentProps<typeof Menu.Separator>) {
  return <Menu.Separator className={cn('my-1 border-t border-border', className)} {...props} />;
}

type ChooseProps = { onChoose: () => void };

export function DropdownMenuItem({
  variant = 'default',
  onChoose,
  className,
  ...props
}: Omit<ComponentProps<typeof Menu.Item>, 'onSelect'> &
  ChooseProps & { variant?: 'default' | 'danger' }) {
  const { choose } = useMenuState();

  return (
    <Menu.Item
      onSelect={() => choose(onChoose)}
      className={cn(
        popoverItem,
        variant === 'danger' &&
          'text-destructive data-[highlighted]:bg-transparent data-[highlighted]:underline active:bg-transparent active:text-destructive-active',
        className,
      )}
      {...props}
    />
  );
}

export const DropdownMenuRadioGroup = Menu.RadioGroup;

export function DropdownMenuRadioItem({
  onChoose,
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Menu.RadioItem>, 'onSelect'> & ChooseProps) {
  const { choose } = useMenuState();

  return (
    <Menu.RadioItem
      onSelect={() => choose(onChoose)}
      className={cn(
        popoverItem,
        'justify-between data-[state=checked]:bg-primary-soft data-[state=checked]:text-accent-foreground data-[highlighted]:data-[state=checked]:bg-primary-soft active:data-[state=checked]:bg-primary-soft',
        className,
      )}
      {...props}
    >
      {children}
      <Menu.ItemIndicator>
        <Check aria-hidden="true" className="size-4" />
      </Menu.ItemIndicator>
    </Menu.RadioItem>
  );
}
