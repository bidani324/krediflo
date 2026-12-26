import { CallbackForm } from "@/components/CallbackForm";
import { IMAGE_BASE } from "@/data/loan-content";

export function CallbackBand() {
  return (
    <section className="kh-callback">
      <div className="kh-wrap">
        <div className="kh-callback-copy">
          <h2 className="kf-display">Rather talk it through?</h2>
          <p className="kh-lede">
            Tell us what you are weighing up. An advisor calls you back during
            working hours.
          </p>
          <img
            src={`${IMAGE_BASE}callback.jpg`}
            alt="A shopkeeper on the phone in the doorway of his shop"
            loading="lazy"
          />
        </div>
        <div className="kh-callback-form">
          <CallbackForm source="homepage" />
        </div>
      </div>
    </section>
  );
}
