class TimerLayout {
  agendaOpen = $state(true);

  readonly toggleAgenda = (): void => {
    this.agendaOpen = !this.agendaOpen;
  };
}

export const timerLayout = new TimerLayout();
