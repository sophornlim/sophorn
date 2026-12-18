/* Skills manager: skills grouped under skill groups with ordering inside each group. */
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { t } from "../i18n/index.js";
import Icon from "../components/Icon.jsx";
import Modal from "../components/Modal.jsx";
import SchemaForm, { useStableId } from "../components/SchemaForm.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/Confirm.jsx";
import { Badge, EmptyState, ErrorBlock, LoadingBlock, PageHeader } from "../components/ui.jsx";

const SKILL_FIELDS = [
  {
    key: "group_id",
    label: "Skill group",
    type: "select",
    required: ["group_id"],
    optionsFrom: "skill-groups",
    optionValue: "id",
    optionLabel: (g) => g.title_en || g.title_km || `Group #${g.id}`,
  },
  { key: "name_en", label: "Skill name (EN)", type: "text", required: ["name_en"] },
  { key: "name_km", label: "Skill name (KM)", type: "text", lang: "km" },
];

export default function SkillsPage({ navigate }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [groups, setGroups] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState(null);
  const loadedRef = useRef(false);

  const load = useCallback(async () => {
    if (!loadedRef.current) setLoading(true);
    try {
      const [groupRows, skillRows] = await Promise.all([api.get("/skill-groups"), api.get("/skills")]);
      setGroups(Array.isArray(groupRows) ? groupRows : []);
      setSkills(Array.isArray(skillRows) ? skillRows : []);
      loadedRef.current = true;
      setError("");
    } catch (err) {
      if (err.status !== 401) setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function skillsOf(groupId) {
    return skills
      .filter((skill) => Number(skill.group_id) === Number(groupId))
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  }

  async function moveSkill(list, index, delta) {
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    const previous = skills;
    const nextOrder = list.slice();
    [nextOrder[index], nextOrder[target]] = [nextOrder[target], nextOrder[index]];
    const order = new Map(nextOrder.map((skill, i) => [skill.id, i + 1]));
    setSkills((prev) => prev.map((skill) => (order.has(skill.id) ? { ...skill, sort_order: order.get(skill.id) } : skill)));
    try {
      await api.post("/reorder", { resource: "skills", ids: nextOrder.map((skill) => skill.id) });
    } catch (err) {
      setSkills(previous);
      toast(err.message, "error");
    }
  }

  async function removeSkill(skill) {
    const ok = await confirm({
      title: "Delete skill?",
      message: `“${skill.name_en || skill.name_km}” will be removed from the skills list.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.del(`/skills/${skill.id}`);
      toast("Skill deleted");
      await load();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  function openSkillEditor(skill, presetGroup) {
    setEditor({ skill: skill || null, presetGroup: presetGroup || null });
  }

  const addSkillButton = (group) => (
    <button className="btn btn-ghost btn-sm" type="button" onClick={() => openSkillEditor(null, group)}>
      <Icon name="plus" />
      {t("Add skill")}
    </button>
  );

  let body = null;
  if (error) {
    body = <ErrorBlock message={error} onRetry={load} />;
  } else if (loading) {
    body = <LoadingBlock label="Loading skills…" />;
  } else if (!groups.length) {
    body = (
      <EmptyState
        icon="tools"
        title="Create a skill group first"
        text="Skills live inside skill groups. Add a group, then come back to add its skills."
        action={
          <button className="btn btn-primary" type="button" onClick={() => navigate("skill-groups")}>
            <Icon name="plus" />
            {t("Go to skill groups")}
          </button>
        }
      />
    );
  } else {
    const known = new Set(groups.map((group) => Number(group.id)));
    const orphans = skills.filter((skill) => !known.has(Number(skill.group_id)));

    body = (
      <div className="skill-groups-admin">
        {groups.map((group) => {
          const list = skillsOf(group.id);
          return (
            <section
              key={group.id}
              className={`panel skill-group-card${group.is_visible === false ? " is-hidden-group" : ""}`}
            >
              <header className="skill-group-head">
                <div>
                  <h2>{t(group.title_en || group.title_km || `Group #${group.id}`)}</h2>
                  <div className="item-badges">
                    {group.is_visible === false ? <Badge kind="muted">Hidden group</Badge> : null}
                    <Badge kind="neutral">{`${list.length} skill${list.length === 1 ? "" : "s"}`}</Badge>
                  </div>
                </div>
                {addSkillButton(group)}
              </header>
              <div className="skill-rows">
                {list.length ? (
                  list.map((skill, i) => (
                    <div className="skill-row" key={skill.id}>
                      <span className="skill-order">{String(i + 1).padStart(2, "0")}</span>
                      <div className="skill-names">
                        <span className="skill-name-en">{t(skill.name_en || skill.name_km || "—")}</span>
                        {skill.name_km && skill.name_km !== skill.name_en ? (
                          <span className="skill-name-km" lang="km">
                            {skill.name_km}
                          </span>
                        ) : null}
                      </div>
                      <div className="item-actions">
                        <button
                          className="icon-btn"
                          type="button"
                          title={t("Move up")}
                          aria-label={t("Move skill up")}
                          disabled={i === 0}
                          onClick={() => moveSkill(list, i, -1)}
                        >
                          <Icon name="up" />
                        </button>
                        <button
                          className="icon-btn"
                          type="button"
                          title={t("Move down")}
                          aria-label={t("Move skill down")}
                          disabled={i === list.length - 1}
                          onClick={() => moveSkill(list, i, 1)}
                        >
                          <Icon name="down" />
                        </button>
                        <button
                          className="icon-btn"
                          type="button"
                          title={t("Edit skill")}
                          aria-label={t("Edit skill")}
                          onClick={() => openSkillEditor(skill, group)}
                        >
                          <Icon name="edit" />
                        </button>
                        <button
                          className="icon-btn danger"
                          type="button"
                          title={t("Delete skill")}
                          aria-label={t("Delete skill")}
                          onClick={() => removeSkill(skill)}
                        >
                          <Icon name="trash" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="skills-empty">{t("No skills in this group yet.")}</p>
                )}
              </div>
            </section>
          );
        })}

        {orphans.length ? (
          <section className="panel skill-group-card is-hidden-group">
            <header className="skill-group-head">
              <div>
                <h2>{t("Unassigned skills")}</h2>
                <p className="hint">
                  {t("These skills reference a missing group — edit them to assign a valid group.")}
                </p>
              </div>
            </header>
            <div className="skill-rows">
              {orphans.map((skill) => (
                <div className="skill-row" key={skill.id}>
                  <div className="skill-names">
                    <span className="skill-name-en">{t(skill.name_en || "—")}</span>
                  </div>
                  <div className="item-actions">
                    <button
                      className="icon-btn"
                      type="button"
                      title={t("Edit")}
                      aria-label={t("Edit skill")}
                      onClick={() => openSkillEditor(skill, null)}
                    >
                      <Icon name="edit" />
                    </button>
                    <button
                      className="icon-btn danger"
                      type="button"
                      title={t("Delete")}
                      aria-label={t("Delete skill")}
                      onClick={() => removeSkill(skill)}
                    >
                      <Icon name="trash" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div className="view">
      <PageHeader
        title="Skills"
        subtitle="Technical skills grouped under each skill group. Order the skills and groups to match the public site."
        actions={[
          <button key="groups" className="btn btn-ghost" type="button" onClick={() => navigate("skill-groups")}>
            <Icon name="tools" />
            {t("Manage groups")}
          </button>,
          <button
            key="add"
            className="btn btn-primary"
            type="button"
            disabled={loading || !groups.length}
            onClick={() => openSkillEditor(null, null)}
          >
            <Icon name="plus" />
            {t("Add skill")}
          </button>,
        ]}
      />
      <div className="skills-host">{body}</div>
      {editor ? (
        <SkillEditor
          skill={editor.skill}
          presetGroup={editor.presetGroup}
          groups={groups}
          onClose={() => setEditor(null)}
          load={load}
        />
      ) : null}
    </div>
  );
}

function SkillEditor({ skill, presetGroup, groups, onClose, load }) {
  const toast = useToast();
  const formRef = useRef(null);
  const formId = useStableId("form");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const isNew = !skill;
  const initial = isNew
    ? {
        group_id: presetGroup ? String(presetGroup.id) : String(groups[0]?.id ?? ""),
        name_en: "",
        name_km: "",
      }
    : {
        group_id: String(skill.group_id),
        name_en: skill.name_en || "",
        name_km: skill.name_km || "",
      };

  async function handleSubmit(values) {
    if (savingRef.current) return;
    const payload = {
      group_id: Number(values.group_id),
      name_en: values.name_en,
      name_km: values.name_km,
    };
    savingRef.current = true;
    setSaving(true);
    try {
      if (isNew) await api.post("/skills", payload);
      else await api.put(`/skills/${skill.id}`, payload);
      onClose();
      toast(isNew ? "Skill added" : "Changes saved");
      await load();
    } catch (err) {
      if (formRef.current) formRef.current.showError(err.message, err.fieldKey);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <Modal
      title={t(isNew ? "Add skill" : "Edit skill")}
      subtitle={
        isNew
          ? t("Choose a group and enter the skill name.")
          : t("Khmer text falls back to English when left empty on the Khmer site.")
      }
      size="md"
      onClose={onClose}
      footer={[
        <button key="cancel" className="btn btn-ghost" type="button" onClick={onClose}>
          {t("Cancel")}
        </button>,
        <button key="save" className="btn btn-primary" type="submit" form={formId} disabled={saving}>
          {saving ? t("Saving…") : t(isNew ? "Add skill" : "Save changes")}
        </button>,
      ]}
    >
      <SchemaForm
        ref={formRef}
        id={formId}
        fields={SKILL_FIELDS}
        initial={initial}
        related={{ "skill-groups": groups }}
        isNew={isNew}
        onSubmit={handleSubmit}
      />
    </Modal>
  );
}
