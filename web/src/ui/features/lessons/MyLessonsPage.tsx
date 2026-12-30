import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { Empty, PageHeader } from "../admin-console/components/AdminUi";
import LevelLessonsPage from "./LevelLessonsPage";

/** The lessons of my own grade. A member who is not placed in a grade yet is told so. */
const MyLessonsPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const level = user?.profile?.level;
  if (!level) {
    return (
      <div>
        <PageHeader title={t("mc_title")} />
        <Empty>{t("my_les_no_grade")}</Empty>
      </div>
    );
  }
  return <LevelLessonsPage levelId={level.id} />;
};

export default MyLessonsPage;
