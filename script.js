const SCORE_FIELDS = {
  age: {
    min: 10,
    max: 100,
    required: "Please enter age.",
    minMessage: "You must be at least 10 years old.",
    maxMessage: "You must be at most 100 years old.",
  },
  cci: {
    min: 0,
    max: 9,
    required: "Please enter CCI.",
    minMessage: "You must have a CCI of at least 0.",
    maxMessage: "You must have a CCI of at most 9.",
  },
  aodi: {
    min: 15,
    max: 70,
    required: "Please enter AoDi.",
    minMessage: "You must have an AoDi of at least 15.",
    maxMessage: "You must have an AoDi of at most 70.",
  },
  lvef: {
    min: 20,
    max: 80,
    required: "Please enter LVEF.",
    minMessage: "You must have a LVEF of at least 20%.",
    maxMessage: "You must have a LVEF of at most 80%.",
  },
  lvesdi: {
    min: 10,
    max: 50,
    required: "Please enter LVESDi.",
    minMessage: "You must have a LVESDi of at least 10.",
    maxMessage: "You must have a LVESDi of at most 50.",
  },
};

const RISK_THRESHOLDS = {
  Low: 0,
  Intermediate: 85,
  High: 107,
};

const FIELD_Y = {
  age: 13.35,
  sex: 20.68,
  cci: 28.01,
  nyha: 35.34,
  aodi: 42.67,
  lvef: 50,
  lvesdi: 57.33,
  avs3ms_true: 64.68,
  avs3ms_false: 64.68,
};

const SVG_WIDTH = 639;
const SVG_HEIGHT = 316;
const SVG_NS = "http://www.w3.org/2000/svg";

const form = document.querySelector("#score-form");
const results = document.querySelector("#results");
const separator = document.querySelector(".mobile-separator");
const resultBody = document.querySelector("#result-body");
const noHeader = document.querySelector("#no-header");
const yesHeader = document.querySelector("#yes-header");
const overlay = document.querySelector("#nomogram-overlay");
const resetButton = document.querySelector("#reset-button");

document.querySelectorAll(".tab-button").forEach((button) => {
  button.addEventListener("click", () => {
    const target = button.dataset.tab;

    document.querySelectorAll(".tab-button").forEach((tab) => {
      const active = tab === button;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    document.querySelectorAll(".tab-panel").forEach((panel) => {
      const active = panel.id === `panel-${target}`;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
    });
  });
});

document.querySelectorAll(".range").forEach((range) => {
  const field = range.dataset.rangeFor;
  const input = document.querySelector(`#${field}`);

  range.addEventListener("input", () => {
    input.value = range.value;
    clearFieldError(field);
  });

  input.addEventListener("input", () => {
    if (input.value === "") return;
    const numericValue = Number(input.value);
    if (!Number.isNaN(numericValue)) {
      range.value = String(clamp(numericValue, Number(range.min), Number(range.max)));
    }
  });
});

document.querySelectorAll("select").forEach((select) => {
  updateSelectTone(select);
  select.addEventListener("change", () => {
    updateSelectTone(select);
    clearFieldError(select.name);
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const validation = validateForm();
  if (!validation.valid) {
    validation.firstInvalid.focus();
    return;
  }

  const values = validation.values;
  const points = calculatePoints(values);
  const totalPoints = calculateTotalPoints(points);
  const riskGroups = totalPoints.map(getRiskGroup);
  const probabilities = totalPoints.map(calculateSurvival);

  renderNomogram(points, totalPoints);
  renderTable(totalPoints, probabilities, riskGroups);
  results.hidden = false;
  separator.hidden = false;

  if (window.innerWidth < 1024) {
    smoothScrollTo(results.offsetTop - 28, 1000);
  }
});

resetButton.addEventListener("click", resetForm);

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    resetForm();
  }
});

function validateForm() {
  const values = {};
  let valid = true;
  let firstInvalid = null;

  Object.entries(SCORE_FIELDS).forEach(([field, rules]) => {
    const input = document.querySelector(`#${field}`);
    const rawValue = input.value.trim();
    let error = "";

    if (rawValue === "") {
      error = rules.required;
    } else {
      const value = Number(rawValue);
      if (!Number.isInteger(value)) {
        error = "Please enter a whole number.";
      } else if (value < rules.min) {
        error = rules.minMessage;
      } else if (value > rules.max) {
        error = rules.maxMessage;
      } else {
        values[field] = value;
      }
    }

    if (error) {
      valid = false;
      firstInvalid ||= input;
      setFieldError(field, error);
    } else {
      clearFieldError(field);
    }
  });

  const sex = document.querySelector("#sex");
  const nyha = document.querySelector("#nyha");

  if (!sex.value) {
    valid = false;
    firstInvalid ||= sex;
    setFieldError("sex", "Please select sex.");
  } else {
    values.sex = sex.value;
    clearFieldError("sex");
  }

  if (!nyha.value) {
    valid = false;
    firstInvalid ||= nyha;
    setFieldError("nyha", "Please select NYHA.");
  } else {
    values.nyha = nyha.value;
    clearFieldError("nyha");
  }

  return { valid, values, firstInvalid };
}

function calculatePoints(values) {
  return {
    age: -11.111111 + 1.111111 * values.age,
    sex: values.sex === "female" ? 5.092295 : 0,
    cci: 3.49046 * values.cci,
    nyha: -3.541039 + 3.541039 * Number(values.nyha),
    aodi: -7.241847 + 0.48279 * values.aodi,
    lvef: 21.697412 - 0.271218 * values.lvef,
    lvesdi: -4.527494 + 0.452749 * values.lvesdi,
  };
}

function calculateTotalPoints(points) {
  const rawTotal = Object.values(points).reduce((total, point) => total + point, 0);
  const avsYes = rawTotal < 1e-6 ? 0 : rawTotal;
  return [avsYes + 11.042254, avsYes];
}

function getRiskGroup(totalPoints) {
  if (totalPoints < RISK_THRESHOLDS.Intermediate) return "Low";
  if (totalPoints < RISK_THRESHOLDS.High) return "Intermediate";
  return "High";
}

function calculateSurvival(totalPoints) {
  const exponent = Math.exp((totalPoints - 93.903984) / 18.131663);
  return [
    Math.pow(0.977952, exponent),
    Math.pow(0.9343029, exponent),
    Math.pow(0.8886656, exponent),
  ];
}

function renderTable(totalPoints, probabilities, riskGroups) {
  setRiskHeader(noHeader, riskGroups[0]);
  setRiskHeader(yesHeader, riskGroups[1]);

  resultBody.innerHTML = `
    <tr>
      <td>Total Points</td>
      <td class="${riskCellClass(riskGroups[0])}">${Math.trunc(totalPoints[0])}</td>
      <td class="${riskCellClass(riskGroups[1])}">${Math.trunc(totalPoints[1])}</td>
      <td>...</td>
    </tr>
    ${survivalRow("1-year survival", probabilities, 0)}
    ${survivalRow("3-year survival", probabilities, 1)}
    ${survivalRow("5-year survival", probabilities, 2)}
    <tr>
      <td>
        <span class="risk-help" tabindex="0">
          Risk group<sup>*</sup>
          <span class="tooltip">
            <span>
              <ul>
                <li><strong>Low-risk:</strong> &lt;85 points</li>
                <li><strong>Intermediate-risk:</strong> &ge;85 to &lt;107 points</li>
                <li><strong>High-risk:</strong> &ge;107 points</li>
              </ul>
            </span>
          </span>
        </span>
      </td>
      <td class="${riskLabelClass(riskGroups[0])}">${riskGroups[0]}</td>
      <td class="${riskLabelClass(riskGroups[1])}">${riskGroups[1]}</td>
      <td>...</td>
    </tr>
  `;
}

function survivalRow(label, probabilities, index) {
  const noAvs = probabilities[0][index];
  const yesAvs = probabilities[1][index];
  const benefit = ((yesAvs - noAvs) * 100).toFixed(1);

  return `
    <tr>
      <td>${label}</td>
      <td class="${riskCellClass(getRiskGroupFromProbabilityColumn(0))}">${formatPercent(noAvs)}</td>
      <td class="${riskCellClass(getRiskGroupFromProbabilityColumn(1))}">${formatPercent(yesAvs)}</td>
      <td>${benefit >= 0 ? "+" : ""}${benefit}%</td>
    </tr>
  `;
}

let latestRiskGroups = ["Low", "Low"];

function getRiskGroupFromProbabilityColumn(index) {
  return latestRiskGroups[index];
}

function setRiskHeader(header, riskGroup) {
  header.classList.remove(
    "risk-low-header",
    "risk-intermediate-header",
    "risk-high-header",
  );
  header.classList.add(riskHeaderClass(riskGroup));
  latestRiskGroups[header === noHeader ? 0 : 1] = riskGroup;
}

function renderNomogram(points, totalPoints) {
  overlay.innerHTML = "";
  const arrows = {
    ...points,
    avs3ms_true: 0,
    avs3ms_false: 11.042254,
  };

  Object.entries(arrows).forEach(([field, point], index) => {
    const color =
      field === "avs3ms_false"
        ? "#d41159"
        : field === "avs3ms_true"
          ? "#1a85ff"
          : "#9ca3af";
    makeArrow({
      name: `field-${field}-${index}`,
      startX: toSvgX(pointToPercent(point)),
      startY: toSvgY(FIELD_Y[field]),
      endX: toSvgX(pointToPercent(point)),
      endY: toSvgY(5.8),
      color,
      dashed: true,
    });
  });

  totalPoints.forEach((point, index) => {
    makeArrow({
      name: `total-${index}`,
      startX: toSvgX(pointToPercent(point / 2)),
      startY: toSvgY(71.95),
      endX: toSvgX(pointToPercent(point / 2)),
      endY: toSvgY(94),
      color: index === 0 ? "#d41159" : "#1a85ff",
    });
  });
}

function makeArrow({ name, startX, startY, endX, endY, color, dashed = false }) {
  const circleRadius = SVG_WIDTH * 0.004;
  const headBase = SVG_WIDTH * 0.008;
  const headPeak = SVG_WIDTH * 0.012;
  const lineSpan = SVG_WIDTH * 0.003;
  const lineDash = `${SVG_WIDTH * 0.01} ${SVG_WIDTH * 0.005}`;
  const direction = startY > endY ? 1 : -1;
  const lineEndY = endY + headPeak * direction;

  const defs = createSvg("defs");
  const endMarker = createSvg("marker", {
    id: `${name}-end`,
    markerWidth: headPeak,
    markerHeight: headBase,
    refY: headBase / 2,
    orient: "auto",
    markerUnits: "userSpaceOnUse",
  });
  endMarker.append(
    createSvg("path", {
      d: `M0,0 V${headBase} L${headPeak},${headBase / 2} Z`,
      fill: color,
    }),
  );

  const startMarker = createSvg("marker", {
    id: `${name}-start`,
    markerWidth: 2 * circleRadius,
    markerHeight: 2 * circleRadius,
    refX: circleRadius,
    refY: circleRadius,
    orient: "auto",
    markerUnits: "userSpaceOnUse",
  });
  startMarker.append(
    createSvg("circle", {
      opacity: 0.9,
      cx: circleRadius,
      cy: circleRadius,
      fill: color,
      r: circleRadius,
    }),
  );
  defs.append(startMarker, endMarker);

  const path = createSvg("path", {
    opacity: 0.9,
    d: `M${startX},${startY} L${endX},${lineEndY}`,
    stroke: color,
    "stroke-width": lineSpan,
    "marker-start": `url(#${name}-start)`,
    "marker-end": `url(#${name}-end)`,
  });

  if (dashed) {
    path.setAttribute("stroke-dasharray", lineDash);
  }

  overlay.append(defs, path);
}

function pointToPercent(point) {
  return 22.85 + (point / 100) * 75.13;
}

function toSvgX(percent) {
  return (percent / 100) * SVG_WIDTH;
}

function toSvgY(percent) {
  return (percent / 100) * SVG_HEIGHT;
}

function createSvg(tag, attributes = {}) {
  const element = document.createElementNS(SVG_NS, tag);
  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });
  return element;
}

function formatPercent(value) {
  return `${(100 * value).toFixed(1)}%`;
}

function riskHeaderClass(group) {
  return `risk-${group.toLowerCase()}-header`;
}

function riskCellClass(group) {
  return `risk-${group.toLowerCase()}-cell`;
}

function riskLabelClass(group) {
  return `risk-${group.toLowerCase()}-label`;
}

function setFieldError(field, message) {
  document.querySelector(`[data-field="${field}"]`)?.classList.add("has-error");
  document.querySelector(`[data-error-for="${field}"]`).textContent = message;
}

function clearFieldError(field) {
  document.querySelector(`[data-field="${field}"]`)?.classList.remove("has-error");
  document.querySelector(`[data-error-for="${field}"]`).textContent = "";
}

function updateSelectTone(select) {
  select.classList.toggle("placeholder", !select.value);
}

function resetForm() {
  form.reset();
  Object.keys(SCORE_FIELDS).forEach((field) => {
    clearFieldError(field);
    const range = document.querySelector(`[data-range-for="${field}"]`);
    range.value = range.min;
  });
  clearFieldError("sex");
  clearFieldError("nyha");
  document.querySelectorAll("select").forEach(updateSelectTone);
  results.hidden = true;
  separator.hidden = true;
  overlay.innerHTML = "";
  document.querySelector("#age").focus();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function smoothScrollTo(target, duration) {
  const start = window.scrollY;
  const distance = target - start;
  let startTime = null;

  requestAnimationFrame(function animate(timestamp) {
    startTime ??= timestamp;
    const elapsed = timestamp - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = -distance / 2 * (Math.cos(Math.PI * progress) - 1) + start;
    window.scrollTo(0, eased);
    if (elapsed < duration) requestAnimationFrame(animate);
  });
}
