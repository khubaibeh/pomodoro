<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import { attrs, field } from "./field.styles.ts";
  import Icon from "../icon/Icon.svelte";
  import { readRowErrorId } from "./field-row-context.ts";

  type Props = {
    label: string;
    name: string;
    value: string;
    placeholder?: string | undefined;
    optional?: boolean | undefined;
    optionalLabel?: string | undefined;
    hint?: string | undefined;
    error?: string | undefined;
    invalid?: boolean | undefined;
    suffix?: string | undefined;
    rows?: number | undefined;
    type?: "text" | "number" | "search" | undefined;
    inputmode?: HTMLInputAttributes["inputmode"] | undefined;
    maxlength?: number | undefined;
  };

  let {
    label,
    name,
    value = $bindable(),
    placeholder,
    optional = false,
    optionalLabel = "Optional",
    hint,
    error,
    invalid = false,
    suffix,
    rows,
    type = "text",
    inputmode,
    maxlength,
  }: Props = $props();

  const write = (next: string | number | null | undefined): void => {
    value = next === null || next === undefined ? "" : String(next);
  };

  const id = $props.id();
  const footId = `${id}-foot`;
  const rowErrorId = readRowErrorId();
  const bad = $derived(Boolean(error) || invalid);
  const described = $derived(error || hint ? footId : invalid ? rowErrorId() : undefined);
</script>

<div {...attrs(field.root)}>
  <label for={id} {...attrs(field.label)}>
    {label}{#if optional}<i {...attrs(field.optional)}>{optionalLabel}</i>{/if}
  </label>
  {#if rows}
    <textarea
      {id}
      {name}
      {rows}
      {placeholder}
      {maxlength}
      aria-invalid={bad ? true : undefined}
      aria-describedby={described}
      bind:value
      {...attrs(field.input, field.area, bad && field.invalid)}
    ></textarea>
  {:else}
    <span {...attrs(field.wrap)}>
      <input
        {id}
        {name}
        {type}
        {placeholder}
        {inputmode}
        {maxlength}
        aria-invalid={bad ? true : undefined}
        aria-describedby={described}
        bind:value={() => value, write}
        {...attrs(field.input, Boolean(suffix) && field.withSuffix, bad && field.invalid)}
      />
      {#if suffix}<span aria-hidden="true" {...attrs(field.suffix)}>{suffix}</span>{/if}
    </span>
  {/if}
  {#if error}
    <span id={footId} role="alert" {...attrs(field.error)}>
      <Icon name="alert" size={14} />{error}
    </span>
  {:else if hint}
    <span id={footId} {...attrs(field.hint)}>{hint}</span>
  {/if}
</div>
