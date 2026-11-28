{ pkgs }: {
  deps = [
    pkgs.jdk17
    pkgs.maven
    pkgs.nodejs_20
    pkgs.mysql80
  ];
}
