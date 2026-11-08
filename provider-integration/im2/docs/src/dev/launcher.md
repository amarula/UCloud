# The `launcher` Tool

## Preparing your machine

The following is required of your local machine:

- Your machine should run a recent version of either Linux or macOS
- You must have `docker` installed
- You must be able to use `docker` from the command-line without `sudo` privileges
- You must have `git` installed
- You must have `javac` installed (SDKMAN is a useful tool for installing Java)

You should now clone the UCloud repository:

```
git clone https://github.com/sdu-escience/ucloud.git
```

## Installing and running UCloud

From the repository, start the launcher application:

```
cd ucloud
./launcher
```

This application will guide you through the installation of UCloud and get you up and running. Once UCloud has started,
make sure to select the "Create provider..." item and install one of the providers. The Kubernetes provider is a good
first choice.

Below you can see a demonstration of how to use the launcher tool to install UCloud and the Kubernetes provider.

<script src="https://asciinema.org/a/539738.js" id="asciicast-539738" async="true"></script>

## Launcher troubleshooting

In case something goes wrong, the following troubleshooting steps can be useful to reset your environment:

- Try to delete the `.compose/$envName` and `.compose/current.txt` from your local repository
- If using the remote option, try to delete the `ucloud` folder from the remote machine
- Try to delete the `.compose` folder from your local repository
- Manually look for docker volumes (`docker volume ls`) and docker containers (`docker ps -a`) and remove any which
  start with your environment name.
- Remove the local repository and clone it again

### `ucloud.localhost.direct` does not resolve

The local development environment uses the `*.localhost.direct` domain. It is a public wildcard DNS domain which
resolves every name to `127.0.0.1`.

Some VPN clients and endpoint security products (for example FortiClient's DNS filter) treat DNS answers which point
to loopback or private addresses as DNS-rebinding attacks and remove them. When this happens, the launcher reports
that UCloud is not running and eventually fails with `Gave up waiting for UCloud/Core`, even though all containers
are healthy. The same problem prevents your browser from opening `https://ucloud.localhost.direct/`.

The launcher resolves `ucloud.localhost.direct` to `127.0.0.1` itself and keeps working, but other programs,
including your browser, use the system resolver. To work around the problem, do one of the following:

- Add the fixed hostnames to your hosts file (`/etc/hosts` on Linux and macOS, for example with
  `sudo tee -a /etc/hosts`):

  ```
  127.0.0.1 ucloud.localhost.direct frontend.localhost.direct slurm.localhost.direct k8s.localhost.direct k8s-metrics.localhost.direct registry.localhost.direct ipa.localhost.direct go-slurm.localhost.direct
  ```

  This covers the UI and the fixed service hostnames. Application URLs (for example
  `slurm-<job>.localhost.direct`) use dynamic names and still require a resolver which supports wildcards.

- Enable Secure DNS (DNS-over-HTTPS) in your browser. This bypasses the system resolver and also resolves the
  dynamic application names.
