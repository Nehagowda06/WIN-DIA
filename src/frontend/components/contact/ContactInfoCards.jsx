import { SOCIAL_LINKS } from "@/src/frontend/lib/constants";

export function ContactInfoCards() {
  return (
    <div className="win-info-side">
      <div className="win-contact-cards-vertical">
        {/* Location Card */}
        <div className="win-info-card-vertical">
          <div className="win-card-accent"></div>
          <div className="win-card-content">
            <h3 className="win-card-title-vertical">Location</h3>
            <p className="win-card-text-vertical">Mysore, Karnataka</p>
            <p className="win-card-subtext-vertical">India</p>
          </div>
        </div>

        {/* Email Card */}
        <div className="win-info-card-vertical">
          <div className="win-card-accent"></div>
          <div className="win-card-content">
            <h3 className="win-card-title-vertical">Email</h3>

            <a
              href="mailto:kcfpl2022@gmail.com"
              className="win-card-link-vertical"
            >
              kcfpl2022@gmail.com
            </a>
          </div>
        </div>

        {/* Phone Card */}
        <div className="win-info-card-vertical">
          <div className="win-card-accent"></div>
          <div className="win-card-content">
            <h3 className="win-card-title-vertical">Phone</h3>
            <a href="tel:+919686153413" className="win-card-link-vertical">+91 96861 53413</a>
            <p className="win-card-hours-vertical">Monday - Friday, 9:00 AM - 6:00 PM IST</p>
          </div>
        </div>

        {/* Social Card */}
        <div className="win-info-card-vertical">
          <div className="win-card-accent"></div>

          <div className="win-card-content">
            <h3 className="win-card-title-vertical">Social</h3>

            <div className="win-social-links-vertical">

              {/* Instagram */}
              <a
                href={SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="win-social-link-vertical"
                onClick={(e) => {
                  e.stopPropagation();
                }}
              >
                Instagram
              </a>

              {/* LinkedIn */}
              <a
                href="https://www.linkedin.com/in/g-tejaswini-281a7b340/"
                target="_blank"
                rel="noopener noreferrer"
                className="win-social-link-vertical"
                onClick={(e) => {
                  e.stopPropagation();
                }}
              >
                LinkedIn
              </a>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
