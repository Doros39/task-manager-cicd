from pathlib import Path

STEPS_LIST = list(range(10, 101, 10))
BASE_DIR = Path(__file__).parent

def generate_jenkins():
    out = BASE_DIR / "jenkins"
    out.mkdir(exist_ok=True)

    # Uniwersalny sparametryzowany Jenkinsfile do szybkiego odpalania dowolnego N (10..100)
    param_jf = """properties([
    parameters([
        choice(name: 'STEPS', choices: ['10', '20', '30', '40', '50', '60', '70', '80', '90', '100'], description: 'Liczba krokow testu syntetycznego')
    ])
])

node {
    def totalSteps = params.STEPS.toInteger()
    for (int i = 1; i <= totalSteps; i++) {
        stage("Step ${i}") {
            sh "echo 'test ${i}'"
        }
    }
}
"""
    (out / "Jenkinsfile.synthetic").write_text(param_jf, encoding="utf-8")

    # Osobne pliki dla kazdego N (np. jako materialy do zalacznikow)
    for n in STEPS_LIST:
        jf = f"""node {{
    for (int i = 1; i <= {n}; i++) {{
        stage("Step ${{i}}") {{
            sh "echo 'test ${{i}}'"
        }}
    }}
}}
"""
        (out / f"Jenkinsfile.{n}").write_text(jf, encoding="utf-8")


def generate_github_actions():
    out = BASE_DIR / "github"
    out.mkdir(exist_ok=True)

    for n in STEPS_LIST:
        lines = [
            f"name: Synthetic Benchmark {n} steps",
            "on:",
            "  workflow_dispatch:",
            "jobs:",
            "  synthetic:",
            "    runs-on: self-hosted",
            "    steps:",
        ]
        for i in range(1, n + 1):
            lines.append(f"      - name: Step {i}")
            lines.append(f"        run: echo 'test {i}'")
        (out / f"synthetic-{n}.yml").write_text("\n".join(lines) + "\n", encoding="utf-8")


def generate_gitlab():
    out = BASE_DIR / "gitlab"
    out.mkdir(exist_ok=True)

    for n in STEPS_LIST:
        lines = [
            "default:",
            "  image: alpine:3.20",
            "  tags:",
            "    - self-hosted",
            "",
            "stages:",
            "  - synthetic",
            "",
        ]
        for i in range(1, n + 1):
            lines.append(f"step_{i:03d}:")
            lines.append("  stage: synthetic")
            if i > 1:
                lines.append(f"  needs: [step_{i-1:03d}]")
            lines.append("  script:")
            lines.append(f"    - echo 'test {i}'")
            lines.append("")
        (out / f"gitlab-ci-{n}.yml").write_text("\n".join(lines), encoding="utf-8")


def generate_woodpecker():
    out = BASE_DIR / "woodpecker"
    out.mkdir(exist_ok=True)

    for n in STEPS_LIST:
        lines = [
            "when:",
            "  - event: manual",
            "",
            "steps:",
        ]
        for i in range(1, n + 1):
            lines.append(f"  - name: step-{i:03d}")
            lines.append("    image: alpine:3.20")
            lines.append("    commands:")
            lines.append(f"      - echo 'test {i}'")
        (out / f"woodpecker-{n}.yaml").write_text("\n".join(lines) + "\n", encoding="utf-8")


if __name__ == "__main__":
    generate_jenkins()
    generate_github_actions()
    generate_gitlab()
    generate_woodpecker()
    print("Wygenerowano komplet potokow syntetycznych (10..100) dla 4 platform w folderze benchmarks/!")
