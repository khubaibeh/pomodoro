<script lang="ts" generics="Id extends string">
  import { tick } from "svelte";
  import Button from "../button/Button.svelte";
  import type { ButtonSize, ButtonVariant } from "../button/button.styles.ts";
  import { common } from "../shared/common.styles.ts";
  import Icon from "../icon/Icon.svelte";
  import type { IconName } from "../icon/icons.ts";
  import { attrs, menu } from "./menu.styles.ts";

  type MenuEntry = {
    id: Id;
    label: string;
    meta?: string | undefined;
    icon?: IconName | undefined;
  };

  type Props = {
    label: string;
    items: ReadonlyArray<MenuEntry>;
    onselect: (id: Id) => void;
    selected?: Id | undefined;
    icon?: IconName | undefined;
    variant?: ButtonVariant | undefined;
    size?: ButtonSize | undefined;
  };

  let {
    label,
    items,
    onselect,
    selected,
    icon,
    variant = "default",
    size = "md",
  }: Props = $props();

  const menuId = $props.id();
  let open = $state(false);
  let anchor = $state<HTMLSpanElement>();
  let panel = $state<HTMLDivElement>();

  const entries = (): Array<HTMLButtonElement> =>
    panel ? Array.from(panel.querySelectorAll<HTMLButtonElement>("[role=menuitem]")) : [];

  const focusAt = (index: number): void => {
    const all = entries();
    all.at(((index % all.length) + all.length) % all.length)?.focus();
  };

  const place = (): void => {
    if (!anchor || !panel) return;
    const box = anchor.getBoundingClientRect();
    panel.style.top = `${box.bottom + 6}px`;
    panel.style.left = `${Math.max(8, Math.min(box.left, window.innerWidth - panel.offsetWidth - 8))}px`;
  };

  const show = async (): Promise<void> => {
    panel?.showPopover();
    await tick();
    place();
    focusAt(
      Math.max(
        0,
        items.findIndex((entry) => entry.id === selected),
      ),
    );
  };

  const hide = (): void => {
    panel?.hidePopover();
    anchor?.querySelector("button")?.focus();
  };

  const choose = (id: Id): void => {
    hide();
    onselect(id);
  };

  const onkeydown = (event: KeyboardEvent): void => {
    const all = entries();
    const at = all.findIndex((entry) => entry === document.activeElement);
    if (event.key === "ArrowDown") focusAt(at + 1);
    else if (event.key === "ArrowUp") focusAt(at - 1);
    else if (event.key === "Home") focusAt(0);
    else if (event.key === "End") focusAt(all.length - 1);
    else if (event.key === "Tab") hide();
    else return;
    event.preventDefault();
  };
</script>

<span bind:this={anchor}>
  <Button
    {label}
    {icon}
    {variant}
    {size}
    trail="down"
    aria-haspopup="menu"
    aria-expanded={open}
    aria-controls={menuId}
    onclick={() => (open ? hide() : show())}
  />
</span>

<div
  bind:this={panel}
  id={menuId}
  popover="auto"
  role="menu"
  aria-label={label}
  tabindex="-1"
  ontoggle={(event) => (open = event.newState === "open")}
  {onkeydown}
  {...attrs(menu.panel)}
>
  {#each items as entry (entry.id)}
    <button
      type="button"
      role="menuitem"
      tabindex="-1"
      onclick={() => choose(entry.id)}
      {...attrs(common.pressable, common.focusRing, menu.item)}
    >
      {#if entry.icon}<Icon name={entry.icon} size={16} xstyle={menu.icon} />{/if}
      <span {...attrs(menu.body)}>
        <span>{entry.label}</span>
        {#if entry.meta}<span {...attrs(menu.meta)}>{entry.meta}</span>{/if}
      </span>
      {#if entry.id === selected}<Icon name="check" size={16} xstyle={menu.check} />{/if}
    </button>
  {/each}
</div>
