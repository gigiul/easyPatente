export const dashboardCss = `.ep-admin,
.ep-tooltip,
.ep-glossary {
  font-family:
    Inter,
    -apple-system,
    BlinkMacSystemFont,
    "Segoe UI",
    sans-serif;
  color: #213043;
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
.ep-admin *,
.ep-tooltip *,
.ep-glossary * {
  box-sizing: border-box;
}
.ep-admin button,
.ep-admin select,
.ep-tooltip button,
.ep-glossary button {
  font: inherit;
}
.ep-admin button,
.ep-glossary button {
  cursor: pointer;
}
.ep-admin button:disabled {
  cursor: wait;
  opacity: 0.6;
}
.ep-admin button:focus-visible,
.ep-admin a:focus-visible,
.ep-admin select:focus-visible,
.ep-glossary button:focus-visible {
  outline: 3px solid #8aafff;
  outline-offset: 3px;
}
.ep-admin h1,
.ep-admin h2,
.ep-admin h3,
.ep-admin p,
.ep-admin figure,
.ep-glossary h2,
.ep-glossary h3,
.ep-glossary p {
  margin: 0;
}
.ep-admin button,
.ep-admin select {
  color: inherit;
}
.ep-admin a {
  color: inherit;
  text-decoration: none;
}
.ep-admin {
  color-scheme: light;
  display: flex;
  height: 100dvh;
  min-height: 100vh;
  width: 100%;
  background: #f4f6fa;
  overflow: hidden;
}
.ep-sidebar {
  width: 224px;
  flex-shrink: 0;
  background: #112236;
  color: #a8b7c9;
  padding: 30px 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 32px;
}
.ep-brand {
  display: flex;
  gap: 11px;
  align-items: center;
  padding: 0 10px;
}
.ep-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 38px;
  border-radius: 11px;
  background: #a8c3ff;
  color: #112236;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -2px;
}
.ep-brand strong {
  display: block;
  color: white;
  font-size: 19px;
  letter-spacing: -0.7px;
}
.ep-brand small {
  display: block;
  font-size: 11px;
  color: #a6b8cf;
  letter-spacing: 0.25px;
}
.ep-nav-caption {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.8px;
  color: #8092a9;
  padding: 0 14px;
  margin-bottom: 12px;
}
.ep-sidebar nav {
  display: grid;
  gap: 6px;
}
.ep-sidebar nav button {
  border: 0;
  background: none;
  color: #b9c6d6;
  padding: 12px 14px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
  font-size: 13px;
  font-weight: 500;
  transition: background 0.15s;
}
.ep-sidebar nav button:hover {
  background: #1b334d;
  color: white;
}
.ep-sidebar nav button[aria-current="page"] {
  background: #294766;
  color: white;
}
.ep-sidebar nav button[aria-current="page"] svg {
  color: #b4ceff;
}
.ep-nav-dot {
  width: 5px;
  height: 5px;
  margin-left: auto;
  border-radius: 50%;
  background: #b4ceff;
}
.ep-sidebar-bottom {
  margin-top: auto;
  display: grid;
  gap: 18px;
}
.ep-sidebar-help {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 12px 14px;
  border: 1px solid #38506b;
  border-radius: 10px;
  background: transparent;
  color: #d4dfef;
  font-size: 12px;
}
.ep-sidebar-privacy {
  display: flex;
  gap: 10px;
  padding: 16px 12px;
  border-top: 1px solid #29415b;
  font-size: 11px;
  line-height: 1.6;
}
.ep-sidebar-privacy svg {
  flex-shrink: 0;
  color: #9aceb9;
}
.ep-sidebar-privacy strong {
  display: block;
  color: #cad6e5;
  font-weight: 500;
}
.ep-shell {
  flex: 1;
  min-width: 0;
  height: 100dvh;
  overflow-y: auto;
  scrollbar-gutter: stable;
}
.ep-topbar {
  min-height: 72px;
  background: #fff;
  border-bottom: 1px solid #e6eaf0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 34px;
  gap: 16px;
}
.ep-breadcrumb {
  display: flex;
  gap: 10px;
  align-items: center;
  font-size: 12px;
  color: #617187;
}
.ep-breadcrumb strong {
  color: #27384d;
  font-weight: 600;
}
.ep-topbar-right {
  display: flex;
  gap: 14px;
  align-items: center;
}
.ep-env {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1px;
  background: #edf1f7;
  padding: 4px 8px;
  border-radius: 5px;
  color: #546782;
}
.ep-back-link {
  font-size: 12px;
  color: #53657c !important;
  display: flex;
  gap: 7px;
  align-items: center;
}
.ep-mobile-brand,
.ep-mobile-nav {
  display: none;
}
.ep-main {
  max-width: 1400px;
  margin: 0 auto;
  padding: 32px 34px 40px;
  display: grid;
  gap: 24px;
}
.ep-demo-ribbon {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 11px 15px;
  background: #fff9e9;
  border: 1px solid #efdfb5;
  border-radius: 10px;
  font-size: 12px;
  color: #705518;
}
.ep-demo-ribbon strong {
  font-weight: 700;
}
.ep-demo-ribbon select {
  background: #fffaf0;
  border-color: #e4d4a9;
  max-width: 200px;
  font-size: 12px;
  padding: 7px 30px 7px 9px;
}
.ep-demo-copy {
  display: flex;
  align-items: center;
  gap: 9px;
}
.ep-demo-copy svg {
  flex-shrink: 0;
}
.ep-demo-control {
  display: flex;
  align-items: center;
  gap: 9px;
  white-space: nowrap;
}
.ep-eyebrow {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.7px;
  color: #6b7b90;
}
.ep-page-heading {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  align-items: center;
}
.ep-page-heading h1 {
  font-size: 31px;
  line-height: 1.2;
  font-weight: 750;
  letter-spacing: -1.1px;
  margin-top: 8px;
}
.ep-page-heading p {
  margin-top: 8px;
  color: #6a798d;
  font-size: 13px;
  max-width: 680px;
}
.ep-button {
  border: 1px solid #dce3ed;
  border-radius: 9px;
  background: white;
  padding: 10px 14px;
  min-height: 40px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
.ep-button:hover {
  background: #f6f8fc;
}
.ep-button.primary {
  background: #3562df;
  border-color: #3562df;
  color: white;
}
.ep-button.primary:hover {
  background: #2854d0;
}
.ep-button.small {
  padding: 7px 10px;
  min-height: 34px;
}
.ep-icon-button {
  border: 1px solid #dce3ed;
  border-radius: 9px;
  background: white;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.ep-filterbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 16px 18px;
  background: white;
  border: 1px solid #e2e7ef;
  border-radius: 12px;
}
.ep-segment {
  display: inline-flex;
  padding: 3px;
  gap: 2px;
  background: #f0f3f8;
  border: 1px solid #e5eaf2;
  border-radius: 9px;
}
.ep-segment button {
  background: transparent;
  border: 0;
  border-radius: 6px;
  padding: 7px 13px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  color: #68788d;
}
.ep-segment button[aria-pressed="true"] {
  background: white;
  color: #264b9c;
  box-shadow: 0 1px 5px #20354b16;
}
.ep-segment.small button {
  padding: 5px 9px;
  font-size: 11px;
}
.ep-filter-field {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #65758a;
  font-size: 11px;
}
.ep-admin select {
  border: 1px solid #dce3ed;
  border-radius: 8px;
  padding: 8px 26px 8px 10px;
  background: #fff;
  min-height: 35px;
  font-size: 12px;
  max-width: 100%;
}
.ep-filter-help {
  margin-left: auto;
  display: flex;
  gap: 4px;
  align-items: center;
  color: #718096;
  font-size: 11px;
}
.ep-context {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  color: #65758a;
  font-size: 11px;
  padding: 0 2px;
  flex-wrap: wrap;
}
.ep-context > div {
  display: flex;
  align-items: center;
  gap: 7px;
}
.ep-live-dot {
  width: 6px;
  height: 6px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #31847a;
}
.ep-live-dot.stale {
  background: #bd841f;
}
.ep-context button {
  color: #53657c;
  font-size: 11px;
  display: flex;
  align-items: center;
  gap: 5px;
  border: 0;
  background: none;
  padding: 0;
}
.ep-status {
  padding: 12px 15px;
  border-radius: 10px;
  background: #fff7e6;
  border: 1px solid #f0dfb8;
  color: #7e5d21;
  font-size: 12px;
  display: flex;
  align-items: flex-start;
  gap: 9px;
}
.ep-status svg {
  flex-shrink: 0;
  margin-top: 1px;
}
.ep-status strong {
  font-weight: 650;
}
.ep-status-stack {
  display: grid;
  gap: 9px;
}
.ep-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}
.ep-kpis.three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.ep-stat {
  background: white;
  border: 1px solid #e1e7ef;
  border-radius: 14px;
  padding: 19px 20px;
  min-width: 0;
}
.ep-stat-top {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  color: #5e6f84;
  font-size: 12px;
}
.ep-stat-icon {
  display: inline-flex;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.ep-stat-icon.blue {
  color: #4069d4;
  background: #edf2ff;
}
.ep-stat-icon.green {
  color: #31847a;
  background: #edf7f3;
}
.ep-stat-icon.purple {
  color: #9367bc;
  background: #f4eef9;
}
.ep-stat-icon.amber {
  color: #b47b23;
  background: #fbf4e7;
}
.ep-stat-value {
  font-size: 33px;
  font-weight: 720;
  letter-spacing: -1.2px;
  line-height: 1.35;
  margin-top: 13px;
  display: flex;
  align-items: center;
  gap: 7px;
  font-variant-numeric: tabular-nums;
}
.ep-stat p {
  margin-top: 5px;
  font-size: 11px;
  color: #728196;
  line-height: 1.6;
}
.ep-stat-note {
  font-size: 10px;
  display: block;
  margin-top: 6px;
  color: #8290a1;
}
.ep-grid {
  display: grid;
  gap: 22px;
  align-items: stretch;
}
.ep-grid.wide {
  grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr);
}
.ep-grid.equal {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.ep-card {
  background: white;
  border: 1px solid #e1e7ef;
  border-radius: 14px;
  padding: 22px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.ep-card-heading {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}
.ep-title-line {
  display: flex;
  align-items: center;
  gap: 5px;
}
.ep-card h2 {
  font-size: 15px;
  line-height: 1.4;
  font-weight: 650;
  letter-spacing: -0.2px;
}
.ep-card-heading p {
  color: #7a8798;
  font-size: 11px;
  line-height: 1.6;
  margin-top: 4px;
}
.ep-card-heading > select {
  max-width: 190px;
  flex-shrink: 0;
}
.ep-help {
  background: transparent;
  border: 0;
  color: #91a0b2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 3px;
  flex-shrink: 0;
  border-radius: 7px;
}
.ep-help:hover {
  color: #315ecb;
  background: #eef3ff;
}
.ep-tooltip {
  position: fixed;
  z-index: 10000;
  background: #162b43;
  color: #e1e9f4;
  padding: 15px 17px;
  border-radius: 11px;
  box-shadow: 0 10px 40px #10243a35;
  font-size: 12px;
  line-height: 1.65;
  max-height: calc(100dvh - 32px);
  overflow: auto;
  pointer-events: auto;
}
.ep-tooltip strong {
  display: block;
  font-size: 13px;
  color: white;
  margin-bottom: 5px;
}
.ep-tooltip span {
  display: block;
}
.ep-note {
  font-size: 11px !important;
  line-height: 1.65 !important;
  color: #78879a !important;
}
.ep-scope {
  align-self: flex-start;
  border-radius: 5px;
  background: #f2f5f9;
  color: #6e7c8f;
  font-size: 10px;
  padding: 4px 7px;
  margin-top: -5px;
}
.ep-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 180px;
  padding: 24px 12px;
  text-align: center;
  gap: 8px;
}
.ep-empty-icon {
  width: 44px;
  height: 44px;
  background: #f2f5f9;
  color: #96a4b7;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  margin-bottom: 4px;
}
.ep-empty strong {
  font-size: 13px;
  font-weight: 600;
  color: #52637a;
}
.ep-empty p {
  font-size: 11px;
  color: #8591a2;
  max-width: 330px;
}
.ep-funnel {
  display: grid;
  gap: 17px;
}
.ep-funnel-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 70px 95px;
  font-size: 9px;
  text-transform: uppercase;
  letter-spacing: 0.7px;
  color: #8593a6;
  gap: 10px;
}
.ep-funnel-head span:not(:first-child) {
  text-align: right;
}
.ep-funnel-row {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 70px 95px;
  align-items: center;
  gap: 10px;
  min-height: 42px;
  padding: 0 0 11px;
}
.ep-funnel-label {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 12px;
  z-index: 1;
}
.ep-step-number {
  font-size: 9px;
  color: #6f8198;
  width: 21px;
  height: 21px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #f0f4fb;
  flex-shrink: 0;
}
.ep-funnel-row > strong {
  font-variant-numeric: tabular-nums;
  font-weight: 650;
  font-size: 15px;
  text-align: right;
}
.ep-funnel-rate {
  text-align: right;
  font-size: 11px;
  color: #6b7b90;
  font-variant-numeric: tabular-nums;
}
.ep-funnel-track {
  position: absolute;
  height: 5px;
  background: #f0f3f8;
  bottom: 0;
  left: 30px;
  right: 105px;
  border-radius: 4px;
  overflow: hidden;
}
.ep-funnel-track span {
  height: 100%;
  display: block;
  background: #416de4;
  border-radius: 4px;
  transition: width 0.25s;
}
.ep-admin figcaption {
  font-size: 10px;
  color: #8592a4;
  line-height: 1.6;
  margin-top: 3px;
}
.ep-highlight {
  border-radius: 14px;
  background: #172d47;
  color: #d1deef;
  padding: 25px;
  display: flex;
  flex-direction: column;
  gap: 17px;
  position: relative;
  overflow: hidden;
}
.ep-highlight:after {
  content: "";
  position: absolute;
  right: -65px;
  top: -50px;
  width: 210px;
  height: 210px;
  border: 1px solid #36506f;
  border-radius: 50%;
  pointer-events: none;
}
.ep-highlight-top {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 9px;
  letter-spacing: 1.4px;
  color: #9fb6d3;
  z-index: 1;
}
.ep-highlight-icon {
  display: flex;
  color: #b8d5c8;
}
.ep-highlight h2 {
  font-size: 21px;
  line-height: 1.35;
  font-weight: 600;
  letter-spacing: -0.5px;
  color: white;
  z-index: 1;
}
.ep-highlight-value {
  font-size: 46px;
  line-height: 1.1;
  font-weight: 650;
  letter-spacing: -1.5px;
  color: #b5dec9;
  z-index: 1;
}
.ep-highlight p {
  font-size: 12px;
  line-height: 1.7;
  max-width: 300px;
  z-index: 1;
}
.ep-highlight button {
  border: 1px solid #4d6582;
  background: #203d5c;
  color: white;
  border-radius: 8px;
  padding: 10px 13px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  font-size: 12px;
  margin-top: auto;
  z-index: 1;
}
.ep-highlight button:hover {
  background: #2b4d70;
}
.ep-highlight-note {
  font-size: 10px;
  color: #90a8c4;
}
.ep-bars {
  display: grid;
  gap: 14px;
}
.ep-bar-list {
  display: grid;
  gap: 18px;
}
.ep-bar-label {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  margin-bottom: 7px;
}
.ep-bar-label strong {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ep-bar-track {
  height: 8px;
  background: #f0f3f8;
  border-radius: 8px;
  overflow: hidden;
}
.ep-bar-track span {
  display: block;
  height: 100%;
  background: #6e90ed;
  border-radius: 8px;
  transition: width 0.25s;
}
.ep-bars.green .ep-bar-track span {
  background: #65a595;
}
.ep-bar-row small {
  font-size: 10px;
  color: #7a899c;
}
.ep-rings {
  display: grid;
  gap: 20px;
}
.ep-retention {
  display: flex;
  align-items: center;
  gap: 20px;
}
.ep-ring {
  position: relative;
  width: 104px;
  height: 104px;
  flex-shrink: 0;
}
.ep-ring strong {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 650;
  letter-spacing: -0.5px;
  font-variant-numeric: tabular-nums;
}
.ep-retention h3 {
  font-size: 13px;
  font-weight: 600;
}
.ep-retention p {
  font-size: 11px;
  color: #7d8b9e;
  margin-top: 3px;
}
.ep-retention small {
  display: block;
  margin-top: 9px;
  color: #51657f;
  font-size: 11px;
}
.ep-overview-footer {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #7a8a9e;
  padding: 3px 4px;
  font-size: 11px;
}
.ep-overview-footer > svg {
  flex-shrink: 0;
  color: #679d8c;
}
.ep-overview-footer strong {
  color: #536780;
  font-weight: 600;
}
.ep-overview-footer button {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 600;
  border: 0;
  background: none;
  color: #4168c4;
  margin-left: auto;
}
.ep-landing-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 15px;
}
.ep-landing-actions > div {
  border: 1px solid #e8edf4;
  border-radius: 11px;
  padding: 17px;
  min-width: 0;
}
.ep-action-icon {
  display: block;
  color: #6e89ba;
  margin-bottom: 12px;
}
.ep-landing-actions strong {
  display: block;
  font-size: 28px;
  letter-spacing: -0.7px;
  font-weight: 650;
}
.ep-landing-actions h3 {
  font-size: 11px;
  font-weight: 600;
  margin-top: 7px;
}
.ep-landing-actions p {
  font-size: 10px;
  color: #7c899b;
  margin-top: 4px;
}
.ep-grid.equal .ep-landing-actions {
  grid-template-columns: 1fr;
}
.ep-grid.equal .ep-landing-actions > div {
  display: grid;
  grid-template-columns: 26px 65px 1fr;
  gap: 0 12px;
  align-items: center;
  padding: 12px;
}
.ep-grid.equal .ep-action-icon {
  grid-row: span 2;
  margin: 0;
}
.ep-grid.equal .ep-landing-actions strong {
  grid-row: span 2;
  font-size: 24px;
}
.ep-grid.equal .ep-landing-actions h3,
.ep-grid.equal .ep-landing-actions p {
  margin: 0;
}
.ep-tutorial-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  padding: 10px 0;
}
.ep-tutorial-stats > div {
  padding: 0 20px;
  border-right: 1px solid #e5eaf2;
}
.ep-tutorial-stats > div:first-child {
  padding-left: 0;
}
.ep-tutorial-stats > div:last-child {
  border: 0;
}
.ep-tutorial-stats strong {
  display: block;
  font-size: 32px;
  font-weight: 650;
  letter-spacing: -1px;
}
.ep-tutorial-stats span {
  font-size: 12px;
  color: #6e7f94;
}
.ep-legend {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  font-size: 10px;
  color: #748399;
}
.ep-legend span {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ep-legend i {
  width: 7px;
  height: 7px;
  border-radius: 2px;
  display: inline-block;
}
.ep-stacked .green,
.ep-legend .green {
  background: #67a895;
}
.ep-stacked .blue,
.ep-legend .blue {
  background: #6c8fe8;
}
.ep-stacked .amber,
.ep-legend .amber {
  background: #dfb46b;
}
.ep-stacked .muted,
.ep-legend .muted {
  background: #dce3ec;
}
.ep-admin .ep-stat-icon.green {
  background: #edf7f3;
}
.ep-admin .ep-stat-icon.blue {
  background: #edf2ff;
}
.ep-admin .ep-stat-icon.amber {
  background: #fbf4e7;
}
.ep-dropoff {
  display: grid;
  gap: 20px;
}
.ep-drop-row > div:first-child {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 9px;
  font-size: 12px;
}
.ep-drop-row strong {
  font-weight: 600;
}
.ep-drop-row > div:first-child > span {
  font-size: 11px;
  color: #7b899b;
}
.ep-stacked {
  display: flex;
  height: 13px;
  background: #e8edf3;
  overflow: hidden;
  border-radius: 5px;
}
.ep-stacked span {
  height: 100%;
}
.ep-drop-counts {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  color: #7b899b;
  font-size: 10px;
  margin-top: 6px;
}
.ep-payment-total {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 3px 0 14px;
}
.ep-payment-total strong {
  font-size: 48px;
  line-height: 1;
  font-weight: 650;
  letter-spacing: -2px;
}
.ep-payment-total > span:last-child {
  font-size: 12px;
  color: #738298;
}
.ep-plan-list {
  display: grid;
  gap: 12px;
  border-top: 1px solid #e5ebf2;
  padding-top: 16px;
}
.ep-plan-list > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 11px;
}
.ep-plan-list strong {
  font-size: 15px;
  font-weight: 600;
}
.ep-info-callout {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  border-radius: 12px;
  padding: 18px 20px;
  background: #eaf0fa;
  color: #617591;
  font-size: 12px;
  line-height: 1.7;
}
.ep-info-callout svg {
  flex-shrink: 0;
  color: #6f8bb6;
  margin-top: 2px;
}
.ep-info-callout strong {
  display: block;
  color: #38577b;
  font-weight: 600;
}
.ep-inline-warning {
  font-size: 11px;
  color: #9b6b28;
  background: #fff8e9;
  padding: 10px;
  border-radius: 7px;
}
.ep-table-wrap {
  overflow-x: auto;
}
.ep-ops-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 12px;
  min-width: 620px;
}
.ep-ops-table thead th {
  padding: 0 14px 12px;
  color: #8a96a7;
  font-size: 10px;
  font-weight: 500;
  white-space: nowrap;
  border-bottom: 1px solid #e8edf4;
}
.ep-ops-table th:first-child {
  padding-left: 0;
}
.ep-ops-table tbody th {
  font-weight: 600;
  white-space: nowrap;
}
.ep-ops-table td,
.ep-ops-table tbody th {
  padding: 18px 14px;
  border-bottom: 1px solid #edf1f6;
  font-variant-numeric: tabular-nums;
}
.ep-ops-table td:last-child {
  width: 210px;
  min-width: 170px;
}
.ep-ops-table small {
  display: block;
  margin-top: 6px;
  font-size: 9px;
  color: #8b96a7;
}
.ep-rate {
  border-radius: 6px;
  padding: 4px 7px;
  font-size: 11px;
  white-space: nowrap;
}
.ep-rate.neutral {
  background: #eef6f2;
  color: #457868;
}
.ep-rate.warning {
  background: #fdf3e4;
  color: #a3742d;
}
.ep-table-wrap > .ep-legend {
  margin-top: 16px;
}
.ep-stacked.latency {
  height: 7px;
}
.ep-client-list {
  display: grid;
}
.ep-client-list > div {
  padding: 13px 0;
  border-bottom: 1px solid #edf1f6;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
}
.ep-client-list > div:last-child {
  border: 0;
}
.ep-client-list > div > strong {
  margin-left: auto;
  font-size: 17px;
  font-weight: 600;
}
.ep-client-list strong {
  font-weight: 600;
}
.ep-client-list small {
  display: block;
  font-size: 10px;
  color: #8290a2;
  margin-top: 3px;
}
.ep-client-dot {
  height: 7px;
  width: 7px;
  background: #73a896;
  border-radius: 50%;
  flex-shrink: 0;
}
.ep-client-dot.failure {
  background: #d39184;
}
.ep-error-panel {
  background: white;
  border: 1px solid #e0e6ee;
  border-radius: 16px;
  min-height: 430px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 16px;
  text-align: center;
  padding: 32px;
}
.ep-error-panel > span {
  background: #f0f4fa;
  color: #6e86a8;
  width: 64px;
  height: 64px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ep-error-panel h2 {
  font-size: 22px;
  font-weight: 650;
  letter-spacing: -0.5px;
}
.ep-error-panel p {
  max-width: 410px;
  font-size: 13px;
  color: #7a889b;
}
.ep-error-actions {
  display: flex;
  gap: 10px;
  margin-top: 6px;
  flex-wrap: wrap;
  justify-content: center;
}
.ep-loading {
  display: grid;
  gap: 22px;
}
.ep-skeleton {
  border-radius: 14px;
  background: linear-gradient(90deg, #e7ecf3, #f0f3f8, #e7ecf3);
  background-size: 200% 100%;
  animation: ep-pulse 1.8s linear infinite;
  height: 150px;
}
.ep-skeleton.large {
  height: 330px;
}
.ep-loading-label {
  font-size: 13px;
  color: #687b94;
}
.ep-footer {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding-top: 8px;
  color: #8b97a8;
  font-size: 10px;
  border-top: 1px solid #e2e8f0;
}
.ep-dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: #10233875;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.ep-glossary {
  width: 650px;
  max-width: 100%;
  max-height: 86dvh;
  overflow: auto;
  background: white;
  border-radius: 18px;
  padding: 28px;
  box-shadow: 0 24px 100px #10233840;
}
.ep-glossary-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.ep-glossary h2 {
  font-size: 25px;
  letter-spacing: -0.7px;
  font-weight: 650;
  margin-top: 8px;
}
.ep-glossary-intro {
  font-size: 13px;
  color: #6f7f94;
  margin: 14px 0 22px !important;
}
.ep-glossary section {
  border-top: 1px solid #e6ebf2;
  padding: 16px 0;
}
.ep-glossary h3 {
  font-size: 13px;
  font-weight: 650;
}
.ep-glossary section p {
  font-size: 12px;
  line-height: 1.75;
  color: #728197;
  margin-top: 6px;
}
.ep-glossary > .ep-button {
  margin-top: 14px;
}
.ep-preview-closed {
  padding: 40px;
  color: #567;
  max-width: 600px;
  margin: auto;
  font-family: system-ui;
}
@keyframes ep-pulse {
  to {
    background-position: -200% 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .ep-admin * {
    transition: none !important;
    animation: none !important;
  }
}
@media (min-width: 1500px) {
  .ep-sidebar {
    width: 246px;
    padding-top: 36px;
  }
  .ep-main {
    padding: 40px 42px;
  }
  .ep-card {
    padding: 26px;
  }
  .ep-kpis {
    gap: 20px;
  }
  .ep-stat {
    padding: 22px;
  }
}
@media (max-width: 1150px) {
  .ep-sidebar {
    width: 202px;
    padding-left: 12px;
    padding-right: 12px;
  }
  .ep-main {
    padding: 26px 24px;
  }
  .ep-topbar {
    padding: 17px 24px;
  }
  .ep-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ep-grid.wide {
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  }
  .ep-funnel-row,
  .ep-funnel-head {
    grid-template-columns: minmax(0, 1fr) 52px 63px;
    gap: 8px;
  }
  .ep-funnel-head {
    font-size: 8px;
    letter-spacing: 0;
  }
  .ep-funnel-track {
    right: 74px;
  }
  .ep-funnel-label {
    font-size: 11px;
    gap: 6px;
  }
  .ep-card {
    padding: 20px;
  }
  .ep-card-heading {
    flex-wrap: wrap;
  }
  .ep-funnel-row > strong {
    font-size: 14px;
  }
  .ep-highlight {
    padding: 22px;
  }
  .ep-highlight h2 {
    font-size: 19px;
  }
  .ep-filter-help {
    margin-left: 0;
  }
  .ep-retention {
    gap: 12px;
  }
  .ep-ring {
    transform: scale(0.88);
    margin: -6px;
    transform-origin: center;
  }
  .ep-landing-actions {
    gap: 10px;
  }
  .ep-landing-actions > div {
    padding: 14px;
  }
}
@media (max-width: 920px) {
  .ep-grid.wide,
  .ep-grid.equal {
    grid-template-columns: 1fr;
  }
  .ep-rings {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .ep-retention {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
  .ep-rings .ep-retention {
    flex-direction: row;
    align-items: center;
  }
  .ep-highlight {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px 24px;
  }
  .ep-highlight-top {
    grid-column: span 2;
  }
  .ep-highlight h2 {
    grid-column: 1;
    grid-row: 2;
  }
  .ep-highlight-value {
    grid-column: 2;
    grid-row: 2;
    font-size: 50px;
    text-align: right;
  }
  .ep-highlight p {
    grid-column: 1/-1;
    max-width: none;
  }
  .ep-highlight button {
    grid-column: 1/-1;
  }
  .ep-highlight-note {
    grid-column: 1/-1;
  }
  .ep-grid.equal .ep-landing-actions {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .ep-grid.equal .ep-landing-actions > div {
    display: block;
  }
  .ep-grid.equal .ep-landing-actions strong {
    font-size: 28px;
  }
  .ep-grid.equal .ep-action-icon {
    margin-bottom: 10px;
  }
  .ep-grid.equal .ep-landing-actions h3 {
    margin-top: 6px;
  }
  .ep-grid.equal .ep-landing-actions p {
    margin-top: 4px;
  }
  .ep-overview-footer {
    flex-wrap: wrap;
  }
  .ep-overview-footer button {
    margin-left: 32px;
  }
}
@media (max-width: 760px) {
  .ep-demo-description {
    display: none;
  }
  .ep-sidebar {
    display: none;
  }
  .ep-main {
    padding: 22px 18px 30px;
    gap: 19px;
  }
  .ep-topbar {
    padding: 14px 18px;
    min-height: 62px;
    position: sticky;
    top: 0;
    z-index: 5;
    flex-wrap: wrap;
    gap: 10px;
  }
  .ep-mobile-brand {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .ep-mobile-brand .ep-logo {
    width: 27px;
    height: 29px;
    font-size: 17px;
    border-radius: 8px;
  }
  .ep-mobile-brand strong {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.6px;
  }
  .ep-breadcrumb {
    display: none;
  }
  .ep-topbar-right {
    gap: 12px;
  }
  .ep-back-link {
    font-size: 11px;
  }
  .ep-mobile-nav {
    display: flex;
    gap: 5px;
    flex-basis: 100%;
    overflow-x: auto;
    scrollbar-width: none;
    padding-top: 5px;
  }
  .ep-mobile-nav::-webkit-scrollbar {
    display: none;
  }
  .ep-mobile-nav button {
    background: none;
    border: 0;
    border-radius: 7px;
    padding: 8px 11px;
    white-space: nowrap;
    font-size: 12px;
    font-weight: 500;
    color: #78879a;
  }
  .ep-mobile-nav button[aria-current="page"] {
    background: #edf2fc;
    color: #365fae;
    font-weight: 650;
  }
  .ep-page-heading h1 {
    font-size: 28px;
  }
  .ep-page-heading p {
    font-size: 12px;
  }
  .ep-page-heading .ep-button {
    font-size: 11px;
    padding: 9px 10px;
  }
  .ep-page-heading .ep-button span {
    display: none;
  }
  .ep-page-heading .ep-button {
    width: 39px;
    min-width: 39px;
    height: 39px;
  }
  .ep-eyebrow {
    font-size: 9px;
  }
  .ep-demo-ribbon {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
    font-size: 11px;
    padding: 12px;
  }
  .ep-demo-copy {
    align-items: flex-start;
  }
  .ep-demo-copy svg {
    margin-top: 2px;
  }
  .ep-demo-control {
    justify-content: space-between;
    width: 100%;
  }
  .ep-demo-ribbon select {
    max-width: 210px;
  }
  .ep-filterbar {
    padding: 12px;
    gap: 10px;
  }
  .ep-filterbar > .ep-segment {
    flex-basis: 100%;
  }
  .ep-filterbar > .ep-segment button {
    flex: 1;
  }
  .ep-filter-field {
    flex: 1;
    display: grid;
    gap: 4px;
    min-width: 118px;
  }
  .ep-filter-field select {
    width: 100%;
  }
  .ep-filter-help {
    font-size: 10px;
    flex-basis: 100%;
  }
  .ep-context {
    font-size: 10px;
    gap: 9px;
    align-items: flex-start;
  }
  .ep-context > div {
    gap: 5px;
    flex-wrap: wrap;
  }
  .ep-context button {
    font-size: 10px;
  }
  .ep-kpis {
    gap: 11px;
  }
  .ep-stat {
    padding: 15px 14px;
    border-radius: 12px;
  }
  .ep-stat-top {
    font-size: 11px;
    align-items: flex-start;
    gap: 5px;
    min-height: 37px;
  }
  .ep-stat-icon {
    width: 28px;
    height: 28px;
    border-radius: 8px;
  }
  .ep-stat-icon svg {
    width: 16px;
    height: 16px;
  }
  .ep-stat-value {
    font-size: 29px;
    margin-top: 10px;
    gap: 2px;
  }
  .ep-stat-value .ep-help {
    min-width: 25px;
    width: 25px;
  }
  .ep-stat p {
    font-size: 10px;
    line-height: 1.6;
  }
  .ep-stat-note {
    font-size: 9px;
  }
  .ep-card {
    padding: 18px;
    border-radius: 12px;
    gap: 17px;
  }
  .ep-card h2 {
    font-size: 14px;
  }
  .ep-card-heading p {
    font-size: 10px;
  }
  .ep-funnel-head {
    grid-template-columns: minmax(0, 1fr) 48px 67px;
  }
  .ep-funnel-row {
    grid-template-columns: minmax(0, 1fr) 48px 67px;
  }
  .ep-funnel-track {
    left: 27px;
    right: 80px;
  }
  .ep-funnel-label {
    font-size: 11px;
  }
  .ep-step-number {
    width: 19px;
    height: 19px;
  }
  .ep-funnel-row > strong {
    font-size: 14px;
  }
  .ep-funnel-rate {
    font-size: 10px;
  }
  .ep-rings {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .ep-rings .ep-retention,
  .ep-retention {
    flex-direction: row;
    align-items: center;
    gap: 20px;
  }
  .ep-ring {
    transform: none;
    margin: 0;
    width: 94px;
    height: 94px;
  }
  .ep-ring svg {
    width: 94px;
    height: 94px;
  }
  .ep-retention h3 {
    font-size: 12px;
  }
  .ep-retention small {
    font-size: 10px;
  }
  .ep-highlight {
    padding: 22px;
  }
  .ep-highlight h2 {
    font-size: 20px;
  }
  .ep-highlight-value {
    font-size: 48px;
  }
  .ep-highlight p {
    font-size: 12px;
  }
  .ep-grid {
    gap: 19px;
  }
  .ep-landing-actions,
  .ep-grid.equal .ep-landing-actions {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .ep-landing-actions > div,
  .ep-grid.equal .ep-landing-actions > div {
    display: grid;
    grid-template-columns: 25px 65px 1fr;
    gap: 0 12px;
    align-items: center;
    padding: 14px;
  }
  .ep-landing-actions .ep-action-icon,
  .ep-grid.equal .ep-landing-actions .ep-action-icon {
    grid-row: span 2;
    margin: 0;
  }
  .ep-landing-actions strong {
    grid-row: span 2;
    font-size: 25px;
  }
  .ep-landing-actions h3,
  .ep-landing-actions p,
  .ep-grid.equal .ep-landing-actions h3,
  .ep-grid.equal .ep-landing-actions p {
    margin: 0;
  }
  .ep-landing-actions h3 {
    font-size: 11px;
  }
  .ep-landing-actions p {
    font-size: 10px;
  }
  .ep-tutorial-stats {
    gap: 10px;
  }
  .ep-tutorial-stats > div {
    padding: 0 10px;
  }
  .ep-tutorial-stats strong {
    font-size: 28px;
  }
  .ep-tutorial-stats span {
    font-size: 11px;
  }
  .ep-drop-counts {
    font-size: 9px;
    gap: 5px;
  }
  .ep-scope {
    font-size: 9px;
  }
  .ep-kpis.three {
    grid-template-columns: 1fr;
  }
  .ep-kpis.three .ep-stat {
    padding: 17px 18px;
  }
  .ep-kpis.three .ep-stat-top {
    min-height: 0;
  }
  .ep-kpis.three .ep-stat-value {
    font-size: 32px;
  }
  .ep-info-callout {
    font-size: 11px;
    padding: 15px;
    gap: 9px;
  }
  .ep-footer {
    font-size: 9px;
    flex-direction: column;
    gap: 6px;
  }
  .ep-glossary {
    padding: 22px;
    max-height: 90dvh;
  }
  .ep-glossary h2 {
    font-size: 22px;
  }
  .ep-glossary-heading .ep-eyebrow {
    font-size: 8px;
  }
  .ep-overview-footer {
    font-size: 10px;
  }
  .ep-overview-footer p {
    flex: 1;
    min-width: 200px;
  }
  .ep-error-panel {
    min-height: 360px;
    padding: 24px 20px;
  }
  .ep-error-panel h2 {
    font-size: 20px;
  }
  .ep-error-panel p {
    font-size: 12px;
  }
}
@media (max-width: 760px) {
  .ep-table-wrap {
    overflow: visible;
  }
  .ep-ops-table {
    min-width: 0;
    display: block;
  }
  .ep-ops-table thead {
    display: none;
  }
  .ep-ops-table tbody {
    display: grid;
    gap: 12px;
  }
  .ep-ops-table tbody tr {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    border: 1px solid #e6ebf2;
    border-radius: 10px;
    padding: 14px;
  }
  .ep-ops-table tbody th {
    grid-column: 1/-1;
    border: 0;
    padding: 0 0 11px;
    font-size: 13px;
  }
  .ep-ops-table tbody th small {
    font-weight: 400;
  }
  .ep-ops-table td {
    border: 0;
    padding: 9px 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
    font-size: 14px;
    min-width: 0;
  }
  .ep-ops-table td:before {
    content: attr(data-label);
    font-size: 10px;
    color: #8a97aa;
    font-weight: 400;
  }
  .ep-ops-table td:last-child {
    grid-column: 1/-1;
    min-width: 0;
    width: auto;
    border-top: 1px solid #edf1f7;
    margin-top: 8px;
    padding: 12px 0 0;
    display: block;
  }
  .ep-ops-table td:last-child:before {
    display: block;
    margin-bottom: 8px;
  }
  .ep-ops-table tbody th small {
    font-size: 9px;
  }
  .ep-ops-table td:last-child small {
    font-size: 10px;
  }
  .ep-ops-table .ep-stacked.latency {
    height: 8px;
  }
  .ep-rate {
    padding: 1px 5px;
  }
}

.ep-content-filters{display:flex;flex-wrap:wrap;gap:14px}.ep-content-filters label{display:grid;gap:6px;max-width:100%;font-size:12px}.ep-content-filters select{max-width:100%}.ep-content-filters label:first-child{flex:1;min-width:0}@media(max-width:600px){.ep-content-filters{display:grid;grid-template-columns:1fr}}
`;
