# Aussie Broadband

Aussie Broadband internet: data usage and quota tracking

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Aussie Broadband** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and enter your **My Aussie** username and password (the ones of my.aussiebroadband.com.au), then save. Use **Test the connection** to check the login. The refresh interval defaults to 15 minutes. Your password stays in Gladys and is only sent to Aussie Broadband. The service is only available in Australia.

## Usage

Open the **Discovery** tab: each broadband service of your account (NBN, fibre...) is offered as a device. Add it to get the sensors: data used, downloaded, uploaded, remaining, quota used (%) and days until the reset. Mobile and phone lines are not covered. The usage is the one the My Aussie portal reports, which is not real time. Unlimited plans have no remaining quota.

## Scenes and dashboards

- **Trigger** _Data quota threshold reached_: fires when a service crosses 80, 90 or 100 % of its quota (filter by service and threshold; variables: threshold, percent used, GB remaining).
- **Trigger** _Usage period reset_: fires when the counter restarts for a new period.
- **Action** _Refresh data usage_: reads the usage now and returns used GB, remaining GB and percent used.
- **Widget** _Data usage_: quota gauge, data used and remaining, days until the reset, and a refresh button. Pick the service in the widget settings.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-aussie-broadband/issues).
