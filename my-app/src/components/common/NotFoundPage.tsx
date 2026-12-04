import EmptyState from "../ui/EmptyState.tsx";
import {ButtonLink} from "../ui/Button.tsx";

const NotFoundPage = () => (
    <EmptyState icon="signpost-split" title="Page not found"
                description="The page you are looking for does not exist or was moved."
                action={<ButtonLink to="/" variant="secondary">Back to home</ButtonLink>}/>
);

export default NotFoundPage;
