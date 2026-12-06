export function AnimatedWordmark(props: { active: boolean }) {
  return (
    <div class="settings-about-wordmark" data-active={props.active} aria-label="WarmCode">
      <span>Warm</span><span>Code</span>
    </div>
  )
}
